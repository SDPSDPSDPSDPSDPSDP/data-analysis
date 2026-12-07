"""Chunk bookkeeping for streaming a query result into one parquet file."""

from collections.abc import Sequence
from pathlib import Path
from typing import Any, Optional

import pyarrow as pa
import pyarrow.parquet as pq

from .row_groups import RowGroupWriter, drain


def _rows_to_table(columns: list[str], rows: Sequence[Any]) -> pa.Table:
    return pa.Table.from_arrays([pa.array(values) for values in zip(*rows)], names=columns)


def _rows_to_typed_table(schema: pa.Schema, rows: Sequence[Any]) -> pa.Table:
    """Build arrays with the fixed schema's types, skipping per-chunk type inference."""
    arrays = [pa.array(values, type=field.type) for field, values in zip(schema, zip(*rows))]
    return pa.Table.from_arrays(arrays, schema=schema)


def _widen(schema: pa.Schema) -> pa.Schema:
    """Arrow infers decimal precision per chunk; widen to the max so later chunks still fit."""
    return pa.schema(
        [
            field.with_type(pa.decimal128(38, field.type.scale)) if pa.types.is_decimal(field.type) else field
            for field in schema
        ]
    )


def _spill(table: pa.Table, spill_dir: Path, index: int) -> Path:
    path = spill_dir / f"{index}.parquet"
    pq.write_table(table, path)
    return path


class ChunkSink:
    """Holds the writer, fixed schema and spilled chunks while a result streams to parquet."""

    def __init__(self, columns: list[str], output_path: Path, spill_dir: Path) -> None:
        self.columns = columns
        self.output_path = output_path
        self.spill_dir = spill_dir
        self.schema = pa.schema([(column, pa.null()) for column in columns])
        self.spilled: list[Path] = []
        self.writer: Optional[RowGroupWriter] = None

    def add(self, index: int, rows: Sequence[Any]) -> None:
        if self.writer is not None:
            self.writer.write(_rows_to_typed_table(self.writer.schema, rows))
            return
        table = _rows_to_table(self.columns, rows)
        self.spilled.append(_spill(table, self.spill_dir, index))
        self.schema = pa.unify_schemas([self.schema, table.schema], promote_options="permissive")
        if not any(pa.types.is_null(field.type) for field in self.schema):
            self._open_writer()

    def finish(self) -> None:
        if self.writer is None:
            # Result ended while some column was still all-NULL (or the result was empty).
            self._open_writer()
        assert self.writer is not None
        self.writer.flush()

    def close(self) -> None:
        if self.writer is not None:
            self.writer.close()

    def _open_writer(self) -> None:
        self.writer = RowGroupWriter(self.output_path, _widen(self.schema))
        drain(self.writer, self.spilled)

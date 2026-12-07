"""Stream a query result into a parquet file without pandas."""

import os
import sys
import tempfile
from pathlib import Path
from typing import Any, Optional

from sqlalchemy import text
from sqlalchemy.engine import Connection, CursorResult, Engine
from tqdm import tqdm

from .chunk_sink import ChunkSink

PARQUET_CHUNK_ROWS = 20_000


def _execute_streaming(
    connection: Connection, sql_query: str, params: Optional[dict[str, Any]], chunk_rows: int
) -> CursorResult:
    """Same parsing rules as helpers.execute_query, but rows are fetched chunk_rows at a time."""
    streaming = connection.execution_options(yield_per=chunk_rows)
    if params:
        return streaming.execute(text(sql_query), params)
    return streaming.exec_driver_sql(sql_query)


def _stream_to_parquet(
    sql_query: str,
    engine: Engine,
    output_path: Path,
    params: Optional[dict[str, Any]],
    chunk_rows: int,
) -> None:
    """Stream the result into one parquet file, chunk_rows rows at a time, without pandas.

    The parquet schema is fixed once every column has a real type. Until then chunks are
    spilled to temporary parquet files next to output_path, so memory stays at one chunk
    even when a column is NULL for millions of leading rows.
    """
    with engine.connect() as connection, tempfile.TemporaryDirectory(dir=output_path.parent) as spill_dir:
        result = _execute_streaming(connection, sql_query, params, chunk_rows)
        sink = ChunkSink(list(result.keys()), output_path, Path(spill_dir))
        # Piped to a log file, every redraw becomes a line; update once a minute there instead.
        interactive = sys.stderr.isatty()
        progress = tqdm(unit=" rows", desc="Fetching", mininterval=0.1 if interactive else 60, ascii=not interactive)
        try:
            for index, rows in enumerate(result.partitions()):
                progress.update(len(rows))
                sink.add(index, rows)
            sink.finish()
        finally:
            progress.close()
            sink.close()


def query_to_parquet(
    sql_query: str,
    engine: Engine,
    output_path: Path,
    params: Optional[dict[str, Any]] = None,
    chunk_rows: int = PARQUET_CHUNK_ROWS,
) -> None:
    """Write to a .part file first, so a failed query never leaves a truncated parquet at output_path."""
    output_path = Path(output_path)
    part_path = output_path.with_name(output_path.name + ".part")
    try:
        _stream_to_parquet(sql_query, engine, part_path, params, chunk_rows)
    except BaseException:
        part_path.unlink(missing_ok=True)
        raise
    os.replace(part_path, output_path)

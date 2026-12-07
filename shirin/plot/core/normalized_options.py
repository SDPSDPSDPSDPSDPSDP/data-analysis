from dataclasses import dataclass
from typing import Any, ClassVar, Optional, Union

from ..config.colors import BACKGROUND_COLOR
from .categorical_options import GROUP_BY_CONFLICT, CategoricalPlotOptions


@dataclass
class NormalizedPlotOptions(CategoricalPlotOptions):
    """Always a 100%-stacked plot of hue shares; `stacked` is ignored.

    Shares are of row counts, or of the summed `value` column when set.
    """

    column_fields: ClassVar[tuple[str, ...]] = ("hue", "axis_column", "value")

    top_n: Optional[int] = None
    value: Optional[str] = None

    def validate(self) -> None:
        super().validate()
        if not self.hue:
            raise ValueError("hue must be specified for normalized plots")
        if self.palette is not None and not isinstance(self.palette, dict):
            raise ValueError("palette must be a dictionary (or None) for normalized plots")
        if self.group_by is not None and self.top_n is not None:
            raise ValueError(GROUP_BY_CONFLICT)


@dataclass
class RemainderPlotOptions(NormalizedPlotOptions):
    """Bars of the fractions in `value`, each filled up to 100% with a lighter remainder segment.

    `palette` and `label_map` belong to the `value` column (a color, or {value or remainder level: color}).
    With `hue` equal to `axis_column`, each bar gets its own color from `category_palette` instead.
    """

    value: str = ""
    category_palette: Optional[Union[dict[Any, str], str]] = None
    background: str = BACKGROUND_COLOR  # remainder tint blends toward this, so it matches the dark mode background

    def validate(self) -> None:
        # Skips NormalizedPlotOptions.validate: hue and palette describe the user's columns here,
        # RemainderPlot turns them into the normalized hue split.
        CategoricalPlotOptions.validate(self)
        if self.group_by is not None:
            raise ValueError(GROUP_BY_CONFLICT)
        if not self.value:
            raise ValueError("value column must be specified")
        if self.hue is not None and self.hue != self.axis_column:
            raise ValueError(f"With remainder, hue must be the category column {self.axis_column!r} or None.")
        if self.hue is not None and self.legend:
            raise ValueError("legend is not supported when bars are colored by category")

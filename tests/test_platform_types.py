"""Every deduction type the platform writes since 2026-12-23 is sorted and named."""
import importlib.util
from pathlib import Path

PLATFORM_TYPES = ("short_ship", "late_otif", "damaged_unsaleables", "spoilage_shortdated", "receiving_miscount",
                  "label_pallet_asn", "pricing_error", "post_audit", "overage", "other", "promo_billback", "slotting")


def _mod(name):
    path = Path(__file__).resolve().parent.parent / "scripts" / f"{name}.py"
    spec = importlib.util.spec_from_file_location("m" + name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_every_type_is_sorted_once_and_has_a_label():
    snap, ext = _mod("00_export_snapshot"), _mod("02_extract_deductions")
    for dtype in PLATFORM_TYPES:
        assert (dtype in snap.TRADE_TYPES) != (dtype in snap.COMPLIANCE_TYPES), dtype
        assert dtype in ext.TYPE_LABELS, dtype
        assert ext.DEDUCTION_ORDER.count(dtype) == 1, dtype

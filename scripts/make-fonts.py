"""Makes the smaller Fraunces files the site loads from the full variable fonts in src/assets/fonts.
Fixing an axis at the one value the site uses keeps the same letter shapes and drops the data for
the other values. Run: pip install fonttools brotli && python3 scripts/make-fonts.py
"""
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

F = "src/assets/fonts/"

def pin(src, axes, out):
    font = instancer.instantiateVariableFont(TTFont(src), axes)
    font.flavor = "woff2"
    font.save(out)

# React site: .font-serif/.display use SOFT 100, WONK 0; the italic accents use SOFT 100 (WONK 0 or 1).
pin(F + "fraunces-latin-full-normal.woff2", {"SOFT": 100, "WONK": 0}, F + "fraunces-latin-soft-normal.woff2")
pin(F + "fraunces-latin-full-italic.woff2", {"SOFT": 100}, F + "fraunces-latin-soft-italic.woff2")
# Static landing pages (public/<slug>/) use Fraunces with its default SOFT 0, WONK 1.
pin(F + "fraunces-latin-full-normal.woff2", {"SOFT": 0, "WONK": 1}, "public/fonts/fraunces-latin-normal.woff2")
# The stamp "P" on the Club card (StampCard.tsx) uses the italic unsoft: only that glyph, every axis kept.
opts = subset.Options()
opts.flavor = "woff2"
opts.layout_features = ["*"]
opts.notdef_outline = True
opts.name_IDs = ["*"]
font = TTFont(F + "fraunces-latin-full-italic.woff2")
sub = subset.Subsetter(opts)
sub.populate(text="P")
sub.subset(font)
font.flavor = "woff2"
font.save(F + "fraunces-stamp-p-italic.woff2")

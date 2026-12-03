"""Build the AI Opportunity Radar architecture diagrams (English) with the bank's generator.

Run from anywhere:  python build.py
Needs the bank at ../../arkkitehtuurikuvat/01-context-layer/tools (relative to this file).
Output: ./kuvat/*.svg  (the bank itself is not modified; its Finnish frame text is translated here)
"""
import importlib.util
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.normpath(os.path.join(HERE, "..", "..", "arkkitehtuurikuvat", "01-context-layer", "tools"))
sys.path.insert(0, TOOLS)
sys.path.insert(0, HERE)


def load(path, name):
    spec_ = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec_)
    spec_.loader.exec_module(mod)
    return mod


bd = load(os.path.join(TOOLS, "build_diagrams.py"), "bank_build_diagrams")
import spec  # noqa: E402

bd.OUT = os.path.join(HERE, "kuvat")
ATL, ATL_FILL, ATL_SOFT = "#0C66E4", "#E9F2FF", "#F5F9FF"

# ---------------------------------------------------------------- English frame text
bd.GROUP_LABELS = {
    "platform": "AGENT PLATFORM · interface, not owned by the context layer",
    "behaviour": "AGENT BEHAVIOUR CONTEXT · how the agent works",
    "business": "BUSINESS KNOWLEDGE · what the company means",
    "foundation": "FOUNDATION · cross-cutting capabilities",
}
FOOT_FI = ("Kortit samoilla paikoilla kaikissa kuvissa: ABB vs. SBB vertailtavissa laatikko laatikolta. "
           "Tila julkisista lähteistä 11/2026, tarkista ennen asiakaskäyttöä.")
FOOT_EN = ("Cards sit in the same place in every diagram, so ABB and SBB compare box by box. "
           "Status from Atlassian docs (2 Dec 2026), verified by deploying the app (3 Dec 2026).")
COMMON = {
    FOOT_FI: FOOT_EN,
    ">PYYNTÖPOLKU<": ">REQUEST PATH<",
}
NEUTRAL = dict(COMMON, **{
    "lataa ohjeet, taidot ja muistin · kutsuu työkaluja · ajaa toiminnot": "loads instructions, skills and memory · calls tools · runs actions",
})
ATLASSIAN = dict(COMMON, **{
    "lataa ohjeet, taidot ja muistin · kutsuu työkaluja · ajaa toiminnot":
        "Rovo agent: loads its prompt · calls Rovo actions (Forge functions) · runs approved actions",
    ">Agent runtime &amp; orchestration loop<": ">Atlassian Rovo · agent runtime<",
    "AGENT PLATFORM · interface, not owned by the context layer": "AGENT PLATFORM · ATLASSIAN ROVO",
    ">Context layer<": ">Context layer · Forge app<",
})
REPL = NEUTRAL
_save = bd.Svg.save


def save(self, name):
    for i, part in enumerate(self.p):
        for a, b in REPL.items():
            part = part.replace(a, b)
        self.p[i] = part
    _save(self, name)


bd.Svg.save = save

STATUS_SBB = {
    "ga": ("GA / available", "#E6F4EA", "#2E8B57", ""),
    "preview": ("Preview", "#FFF3D6", "#C8961E", ""),
    "doc": ("Documented, status to verify", "#E6EEF9", "#4A7FC1", ""),
    "partial": ("Our code in the Forge app", "#FBE6D9", "#C06A2B", ""),
    "gap": ("Not used", "#F4F4F4", "#9A9A9A", "6,4"),
}
STATUS_ABB = {
    "ga": ("Core: key MVP capability", "#E6F4EA", "#2E8B57", ""),
    "preview": ("Support: needed lightly", "#E6EEF9", "#4A7FC1", ""),
    "doc": ("Optional or extension", "#FFF3D6", "#C8961E", ""),
    "partial": ("Cross-cutting principle", "#FBE6D9", "#C06A2B", ""),
    "gap": ("Not used in this solution", "#F4F4F4", "#9A9A9A", "6,4"),
}

# 1. ABB usage (vendor-neutral)
bd.STATUS = STATUS_ABB
a = spec.ABB_USE
bd.build_sbb("abb", a, "abb-radar.svg", a["name"])

# 2. SBB on Atlassian, 3. request paths
REPL = ATLASSIAN
bd.STATUS = STATUS_SBB
bd.build_sbb("sbb", spec.SBB, "sbb-atlassian.svg", "AI Opportunity Radar on Atlassian – Forge & Rovo (SBB)")
for fname, p in spec.PATHS.items():
    bd.build_path(fname, p, ("sbb", spec.SBB))

# 4. Container views: add an Atlassian-blue style
REPL = COMMON
bd.C2_BOX["atl"] = (ATL_FILL, ATL, "")
bd.C2_BOUNDARY["atl"] = (ATL_SOFT, ATL, "", ATL)
coral_dark = bd.CORAL_DARK
for fname, m in spec.C2.items():
    bd.CORAL_DARK = ATL if fname == "atlassian-overview.svg" else coral_dark  # tag colour on blue boxes
    bd.build_c2(fname, m)
bd.CORAL_DARK = coral_dark

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FRANXI 解码器标注工具

用途：维护「哪些车型需要加装解码器」，并同步到网站。

用法：
    python tools/decoder-tool.py export   # 从 compat-data.js 导出/刷新标注表（保留已填内容）
    python tools/decoder-tool.py apply    # 把标注表里的「需解码器」写回 compat-data.js

标注表：FRANXI_需解码器标注.xlsx
    - A列 序号：网站数据里的固定下标（勿改、勿排序，作为锚点）
    - B~H列：品牌/车系/配置/起始年/结束年/灯泡型号/灯位/原厂型号（只读参考）
    - I列 需解码器：填「是」或「否」（或 1/0、y/n、true/false）

同步后 compat-data.js 每条记录增加第 9 位：1=需解码器，0=不需要。
"""
import json
import os
import re
import sys

try:
    import openpyxl
except ImportError:
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "--quiet", "openpyxl>=3.1.0"])
    import openpyxl

from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = os.path.join(ROOT, "assets", "compat-data.js")
XLSX = os.path.join(ROOT, "FRANXI_需解码器标注.xlsx")

HEADERS = ["序号", "品牌", "车系", "配置", "起始年", "结束年", "灯泡型号", "灯位", "原厂型号", "需解码器"]
TRUE_VALUES = {"是", "1", "y", "yes", "true", "需要", "需", "√", "✓"}


def load_data():
    s = open(DATA, encoding="utf-8").read()
    raw = json.loads(s.split("=", 1)[1].rstrip(";").rstrip())
    # 每条补齐到 9 位
    out = []
    for r in raw:
        r = list(r)
        while len(r) < 8:
            r.append("")
        decoder = 1 if len(r) > 8 and str(r[8]).strip() in ("1", "true", "True") else 0
        out.append(r[:8] + [decoder])
    prefix = s.split("=", 1)[0] + "="
    return out, prefix


def save_data(raw, prefix):
    ser = json.dumps([r[:9] for r in raw], ensure_ascii=False, separators=(",", ":"))
    open(DATA, "w", encoding="utf-8").write(prefix + ser + ";")
    print("已写回 %s（%d 条）" % (os.path.relpath(DATA, ROOT), len(raw)))


def beam_label(b):
    return {"high": "远光", "low": "近光", "both": "远近光一体", "": ""}.get(b, b)


def do_export():
    raw, _ = load_data()
    # 读已有标注，按序号保留
    existing = {}
    if os.path.exists(XLSX):
        wb = openpyxl.load_workbook(XLSX, read_only=True, data_only=True)
        ws = wb.active
        for row in ws.iter_rows(min_row=2, values_only=True):
            if row and isinstance(row[0], int):
                existing[row[0]] = row[9]
        wb.close()

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "需解码器标注"
    ws.append(HEADERS)

    thin = Side(style="thin", color="FFBFBFBF")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    hdr_fill = PatternFill("solid", fgColor="FF4472C4")
    edit_fill = PatternFill("solid", fgColor="FFFFF2CC")
    ro_font = Font(color="FF6E6E73")

    for c in ws[1]:
        c.font = Font(bold=True, color="FFFFFFFF")
        c.fill = hdr_fill
        c.alignment = Alignment(horizontal="center", vertical="center")
        c.border = border

    for i, r in enumerate(raw):
        brand, series, sub, yf, yt, lamp, beam, oem, dec = r
        prev = existing.get(i, "是" if dec else "否")
        ws.append([i, brand, series, sub or "", yf, yt, lamp or "", beam_label(beam), oem or "", prev])
        row_idx = i + 2
        for col in range(1, 11):
            cell = ws.cell(row=row_idx, column=col)
            cell.border = border
            if col <= 9:
                cell.font = ro_font
            if col == 10:
                cell.fill = edit_fill
                cell.alignment = Alignment(horizontal="center")

    widths = [8, 16, 24, 34, 10, 10, 14, 14, 12, 13]
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = "J2"
    ws.auto_filter.ref = "A1:J%d" % (len(raw) + 1)
    ws.sheet_view.showGridLines = False

    wb.save(XLSX)
    print("已导出 %s（%d 条），请只修改「需解码器」列" % (os.path.relpath(XLSX, ROOT), len(raw)))


def do_apply():
    if not os.path.exists(XLSX):
        print("找不到标注表，请先运行: python tools/decoder-tool.py export")
        sys.exit(1)
    raw, prefix = load_data()
    wb = openpyxl.load_workbook(XLSX, read_only=True, data_only=True)
    ws = wb.active
    flags = {}
    for row in ws.iter_rows(min_row=2, values_only=True):
        if not row or not isinstance(row[0], int):
            continue
        idx = row[0]
        val = str(row[9]).strip().lower() if row[9] is not None else ""
        flags[idx] = 1 if val in TRUE_VALUES else 0
    wb.close()

    changed = 0
    for i, r in enumerate(raw):
        new = flags.get(i, r[8])
        if new != r[8]:
            changed += 1
        r[8] = new
    save_data(raw, prefix)
    need = sum(1 for r in raw if r[8])
    print("标注为「需解码器」:%d 条；本次变更:%d 条" % (need, changed))


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "export":
        do_export()
    elif cmd == "apply":
        do_apply()
    else:
        print(__doc__)

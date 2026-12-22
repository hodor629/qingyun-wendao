#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
青云问道 · 客户端发布清单生成器 (packager.py)
扫描指定目录下的游戏文件，计算 SHA-256 与文件大小，生成 manifest.json。
"""

import os
import sys
import json
import hashlib
import argparse

def compute_sha256(file_path):
    hasher = hashlib.sha256()
    with open(file_path, "rb") as f:
        while chunk := f.read(65536):
            hasher.update(chunk)
    return hasher.hexdigest()

def generate_manifest(game_dir, version, min_version="", changelog=""):
    files_list = []
    total_size = 0
    
    # 忽略清单本身及临时文件
    ignore_files = {
        "manifest.json",
        "QingyunLauncher.exe",
        "version.json",
        ".git",
        ".gitignore",
        "backup"
    }

    for root, dirs, files in os.walk(game_dir):
        # 过滤备份和临时目录
        dirs[:] = [d for d in dirs if d not in {".git", "backup", "__pycache__"}]
        for file in sorted(files):
            if file in ignore_files or file.endswith(".tmp") or file.endswith(".bak"):
                continue
            full_path = os.path.join(root, file)
            rel_path = os.path.relpath(full_path, game_dir).replace("\\", "/")
            size = os.path.getsize(full_path)
            sha = compute_sha256(full_path)
            total_size += size
            files_list.append({
                "path": rel_path,
                "size": size,
                "sha256": sha
            })

    manifest = {
        "game": "QingyunWendao",
        "version": version,
        "min_launcher_version": "0.1.0",
        "changelog": changelog,
        "total_size": total_size,
        "files": files_list
    }
    return manifest

def main():
    parser = argparse.ArgumentParser(description="生成青云问道客户端发布清单 manifest.json")
    parser.add_argument("--dir", default=".", help="游戏分发根目录")
    parser.add_argument("--version", required=True, help="版本号 (如 0.2.0)")
    parser.add_argument("--changelog", default="常规内容更新与修复", help="更新说明")
    parser.add_argument("--output", default="", help="manifest.json 输出路径，默认在 --dir 下")
    args = parser.parse_args()

    target_dir = os.path.abspath(args.dir)
    if not os.path.isdir(target_dir):
        print(f"[错误] 目录不存在: {target_dir}", file=sys.stderr)
        sys.exit(1)

    manifest = generate_manifest(target_dir, args.version, changelog=args.changelog)
    out_path = args.output or os.path.join(target_dir, "manifest.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(f"[成功] 已生成发布清单: {out_path}")
    print(f"  版本: {manifest['version']}")
    print(f"  包含文件数: {len(manifest['files'])}")
    print(f"  总大小: {manifest['total_size']:,} 字节")

if __name__ == "__main__":
    main()

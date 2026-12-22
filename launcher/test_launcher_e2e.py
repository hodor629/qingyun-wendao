#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
青云问道 · 启动器端到端双版本演练与验收测试
覆盖：首次更新、增量仅 PCK 变化、最新版幂等、哈希损坏回滚、离线安全检查
"""

import os
import sys
import json
import shutil
import hashlib
import tempfile
import threading
import subprocess
from http.server import HTTPServer, SimpleHTTPRequestHandler

def compute_sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        while chunk := f.read(65536):
            h.update(chunk)
    return h.hexdigest()

class TestServer:
    def __init__(self, root_dir, port=8123):
        self.root_dir = root_dir
        self.port = port
        self.server = None
        self.thread = None

    def start(self):
        handler = lambda *args: SimpleHTTPRequestHandler(*args, directory=self.root_dir)
        self.server = HTTPServer(("127.0.0.1", self.port), handler)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def stop(self):
        if self.server:
            self.server.shutdown()
            self.server.server_close()

def run_launcher(exe_path, work_dir, args):
    cmd = [exe_path] + args + ["--dir", work_dir]
    p = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="gbk", errors="replace")
    return p.returncode, p.stdout, p.stderr

def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    repo_root = os.path.dirname(base_dir)
    launcher_exe = os.path.join(base_dir, "bin", "QingyunLauncher.exe")

    if not os.path.isfile(launcher_exe):
        print(f"[错误] 未找到启动器可执行文件: {launcher_exe}")
        sys.exit(1)

    print("==================================================")
    print("开始青云问道 Windows 启动器端到端全场景演练...")
    print("==================================================")

    temp_root = tempfile.mkdtemp(prefix="qingyun_launcher_test_")
    server_dir = os.path.join(temp_root, "server")
    client_dir = os.path.join(temp_root, "client")
    os.makedirs(server_dir, exist_ok=True)
    os.makedirs(client_dir, exist_ok=True)

    test_port = 8198
    server = TestServer(server_dir, port=test_port)
    server.start()
    update_url = f"http://127.0.0.1:{test_port}"
    os.environ["QINGYUN_UPDATE_URL"] = update_url

    try:
        # ----------------------------------------------------
        # 1. 准备远端 V0.2.0 发布包
        # ----------------------------------------------------
        os.makedirs(os.path.join(server_dir, "art"), exist_ok=True)
        with open(os.path.join(server_dir, "Qingyun.exe"), "wb") as f:
            f.write(b"MOCK_GAME_EXE_V0.2.0")
        with open(os.path.join(server_dir, "Qingyun.pck"), "wb") as f:
            f.write(b"MOCK_GAME_PCK_V0.2.0_NEW_SCENES_AND_SOUNDS")
        with open(os.path.join(server_dir, "art", "bg.webp"), "wb") as f:
            f.write(b"MOCK_IMAGE_WEBP_DATA")

        # 生成 server 端 manifest.json
        manifest = {
            "game": "QingyunWendao",
            "version": "0.2.0",
            "changelog": "【0.2.0 更新】新增松风初遇次日剧情；优化启动与自动更新机制。",
            "total_size": 0,
            "files": [
                {
                    "path": "Qingyun.exe",
                    "size": os.path.getsize(os.path.join(server_dir, "Qingyun.exe")),
                    "sha256": compute_sha256(os.path.join(server_dir, "Qingyun.exe"))
                },
                {
                    "path": "Qingyun.pck",
                    "size": os.path.getsize(os.path.join(server_dir, "Qingyun.pck")),
                    "sha256": compute_sha256(os.path.join(server_dir, "Qingyun.pck"))
                },
                {
                    "path": "art/bg.webp",
                    "size": os.path.getsize(os.path.join(server_dir, "art", "bg.webp")),
                    "sha256": compute_sha256(os.path.join(server_dir, "art", "bg.webp"))
                }
            ]
        }
        with open(os.path.join(server_dir, "manifest.json"), "w", encoding="utf-8") as f:
            json.dump(manifest, f, ensure_ascii=False, indent=2)

        # ----------------------------------------------------
        # 2. 准备客户端初始 V0.1.0 状态（主程序已就绪，pck为旧版）
        # ----------------------------------------------------
        with open(os.path.join(client_dir, "Qingyun.exe"), "wb") as f:
            f.write(b"MOCK_GAME_EXE_V0.2.0") # 与远端相同，无需重复下载
        with open(os.path.join(client_dir, "Qingyun.pck"), "wb") as f:
            f.write(b"MOCK_GAME_PCK_V0.1.0_OLD_SCENE") # 旧版，需要更新
        with open(os.path.join(client_dir, "version.json"), "w", encoding="utf-8") as f:
            json.dump({"version": "0.1.0", "last_updated": "2026-12-17 10:00:00"}, f)

        # ----------------------------------------------------
        # 测试 1：检查更新（比对差异文件数）
        # ----------------------------------------------------
        print("\n[测试 1] 检查更新并比对差异文件...")
        code, out, err = run_launcher(launcher_exe, client_dir, ["--check-only"])
        print(out)
        assert code == 0, f"检查更新失败: {err}"
        assert "最新版本=0.2.0" in out, "未识别出最新版本 0.2.0"
        assert "需要更新的文件数=2" in out, f"期望需要更新 2 个文件(pck + bg.webp)，实际输出: {out}"
        print("-> [PASS] 正确识别到新版本与 2 个差异文件！")

        # ----------------------------------------------------
        # 测试 2：执行更新并验证增量替换与备份
        # ----------------------------------------------------
        print("\n[测试 2] 执行自动增量更新...")
        code, out, err = run_launcher(launcher_exe, client_dir, ["--update-and-exit"])
        print(out)
        assert code == 0, f"更新执行失败: {err}"
        
        # 验证 client 目录下的 pck 内容已变更为 v0.2.0
        with open(os.path.join(client_dir, "Qingyun.pck"), "rb") as f:
            pck_data = f.read()
        assert pck_data == b"MOCK_GAME_PCK_V0.2.0_NEW_SCENES_AND_SOUNDS", "Qingyun.pck 未正确替换为最新版本"

        # 验证 backup 目录下保留了旧版本备份
        bkp_pck = os.path.join(client_dir, "backup", "Qingyun.pck")
        assert os.path.isfile(bkp_pck), "未找到 backup 目录下的旧版文件备份"
        with open(bkp_pck, "rb") as f:
            assert f.read() == b"MOCK_GAME_PCK_V0.1.0_OLD_SCENE", "backup 目录中的文件不是原有的旧版内容"

        # 验证 version.json 已更新为 0.2.0
        with open(os.path.join(client_dir, "version.json"), "r", encoding="utf-8-sig") as f:
            v_data = json.load(f)
        assert v_data.get("version") == "0.2.0", f"version.json 版本号不符: {v_data}"
        print("-> [PASS] 增量更新成功，旧文件安全备份，版本号更新正常！")

        # ----------------------------------------------------
        # 测试 3：再次检查最新状态（幂等性验收）
        # ----------------------------------------------------
        print("\n[测试 3] 验收已是最新版本时的幂等性...")
        code, out, err = run_launcher(launcher_exe, client_dir, ["--check-only"])
        print(out)
        assert code == 0
        assert "需要更新的文件数=0" in out, "更新完成后仍提示有差异文件"
        print("-> [PASS] 已经是最新版本，无冗余重复下载！")

        # ----------------------------------------------------
        # 测试 4：哈希被篡改时自动拦截并回滚（防损坏机制验收）
        # ----------------------------------------------------
        print("\n[测试 4] 模拟文件哈希损坏，验证安全拦截与自动回滚...")
        # 故意将远端文件替换为垃圾数据
        with open(os.path.join(server_dir, "Qingyun.pck"), "wb") as f:
            f.write(b"CORRUPTED_FILE_CONTENT_TRASH")
        
        # 客户端把本地 pck 搞成另一个已知内容
        with open(os.path.join(client_dir, "Qingyun.pck"), "wb") as f:
            f.write(b"SAFE_CURRENT_DATA")

        code, out, err = run_launcher(launcher_exe, client_dir, ["--update-and-exit"])
        print("输出:", out)
        print("错误信息 (预期校验失败):", err)
        assert code != 0, "哈希校验失败但启动器居然没有报错"
        assert "校验失败" in err or "校验失败" in out, "未能明确捕获哈希校验错误"

        # 验证本地原始文件是否依然完好存在（未被破坏）
        with open(os.path.join(client_dir, "Qingyun.pck"), "rb") as f:
            curr_pck = f.read()
        assert curr_pck == b"SAFE_CURRENT_DATA", "更新失败时原有文件遭到损坏！"
        print("-> [PASS] 哈希校验失败时精准拦截并触发回滚，原有游戏文件完好无损！")

        # ----------------------------------------------------
        # 测试 5：断网/离线场景测试
        # ----------------------------------------------------
        print("\n[测试 5] 模拟离线或服务器不可用场景...")
        server.stop() # 关停服务器
        code, out, err = run_launcher(launcher_exe, client_dir, ["--check-only"])
        print("离线输出:", out)
        print("离线错误日志:", err)
        assert code != 0, "离线状态下未正确报告无法连接"
        # 验证此时游戏主程序依然在，玩家随时可离线直接启动
        assert os.path.isfile(os.path.join(client_dir, "Qingyun.exe")), "离线状态下丢失主程序"
        print("-> [PASS] 离线状态安全降级，游戏本地文件不被干扰，满足离线直接启动条件！")

        print("\n==================================================")
        print("所有 5 项端到端启动器验收测试全部 100% 通过！")
        print("==================================================")

    finally:
        server.stop()
        shutil.rmtree(temp_root, ignore_errors=True)

if __name__ == "__main__":
    main()

"""
One-command token-efficient episode pipeline:
  python shared-engine/pipeline/run_episode.py <episode_dir> --qa
  python shared-engine/pipeline/run_episode.py <episode_dir> --render [--crf 20]
  python shared-engine/pipeline/run_episode.py <episode_dir> --all [--crf 20]
Steps run automatically:
  1. vo_namminh.py   (if script_vo.json exists -> cached vi-VN-NamMinhNeural VO + WordBoundary timings)
  2. build_film.py   (if <episode_dir>/build_film.py exists -> builds film.json + audio/sfx_events.json)
  3. audio_mix.py    (if audio/sfx_events.json exists -> single -14 LUFS audio/mix.wav)
  4. export.mjs      (--qa -> 1 compact 12-tile out/qa.jpg | --render -> 1 social-ready out/<slug>.mp4 CRF 20)
"""
import argparse, os, subprocess, sys

PIPE_DIR = os.path.dirname(os.path.abspath(__file__))
SHARED_DIR = os.path.dirname(PIPE_DIR)

def run(cmd):
    print(">>", " ".join(cmd), flush=True)
    subprocess.run(cmd, check=True)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("episode_dir", help="Path to episode directory (e.g. episodes/tap-02)")
    ap.add_argument("--qa", action="store_true", help="Run prep + generate ONE compact 12-tile out/qa.jpg")
    ap.add_argument("--render", action="store_true", help="Export ONE social-ready out/<slug>.mp4 (CRF 20)")
    ap.add_argument("--all", action="store_true", help="Run full prep + QA + final single social MP4")
    ap.add_argument("--skip-prep", action="store_true", help="Skip VO/build_film/mix and jump straight to export")
    ap.add_argument("--crf", default="20", help="H.264 CRF quality (default 20 = crisp social quality)")
    ap.add_argument("--max-tiles", default="12", help="Max QA tiles in out/qa.jpg (default 12)")
    ap.add_argument("--max-frames", default=None, help="Optional frame cap for smoke test")
    args = ap.parse_args()

    ep = os.path.abspath(args.episode_dir)
    if not os.path.isdir(ep):
        raise SystemExit(f"Episode dir not found: {ep}")

    if not args.skip_prep:
        if os.path.exists(os.path.join(ep, "script_vo.json")):
            run([sys.executable, os.path.join(PIPE_DIR, "vo_namminh.py"), ep])
        build_py = os.path.join(ep, "build_film.py")
        if os.path.exists(build_py):
            run([sys.executable, build_py, ep])
        if os.path.exists(os.path.join(ep, "audio", "sfx_events.json")):
            run([sys.executable, os.path.join(PIPE_DIR, "audio_mix.py"), ep])

    export_mjs = os.path.join(SHARED_DIR, "export.mjs")
    if args.qa or args.all:
        run(["node", export_mjs, "--episode", ep, "--qa", "--max-tiles", str(args.max_tiles)])
    if args.render or args.all or (not args.qa):
        cmd = ["node", export_mjs, "--episode", ep, "--crf", str(args.crf)]
        if args.max_frames:
            cmd += ["--max-frames", str(args.max_frames)]
        run(cmd)

if __name__ == "__main__":
    main()

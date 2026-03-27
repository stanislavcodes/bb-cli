#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOCAL_SKILL_DIR="${PROJECT_ROOT}/skills/bb-brocli"
GLOBAL_SKILL_DIR="${BB_GLOBAL_SKILL_DIR:-$HOME/.agents/skills/bb-brocli}"

if [[ ! -f "${GLOBAL_SKILL_DIR}/SKILL.md" ]]; then
  echo "Global skill not found: ${GLOBAL_SKILL_DIR}/SKILL.md" >&2
  exit 1
fi

mkdir -p "$(dirname "${LOCAL_SKILL_DIR}")"
rm -rf "${LOCAL_SKILL_DIR}"
cp -a "${GLOBAL_SKILL_DIR}" "${LOCAL_SKILL_DIR}"

echo "Pulled skill to ${LOCAL_SKILL_DIR}"

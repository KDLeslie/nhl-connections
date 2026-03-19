#!/usr/bin/env bash
set -euo pipefail

if [[ "${EUID}" -ne 0 ]]; then
  echo "Run this script with sudo/root:"
  echo "  sudo bash scripts/ops/bootstrap-production-vm.sh"
  exit 1
fi

APP_USER="${SUDO_USER:-${USER}}"
if [[ "${APP_USER}" == "root" ]]; then
  echo "APP_USER resolved to root. Set APP_USER to your Linux username."
  echo "Example:"
  echo "  sudo APP_USER=jason bash scripts/ops/bootstrap-production-vm.sh"
  exit 1
fi

APP_HOME="$(getent passwd "${APP_USER}" | cut -d: -f6)"
if [[ -z "${APP_HOME}" ]]; then
  echo "Could not resolve home directory for ${APP_USER}."
  exit 1
fi

APP_DIR="${APP_DIR:-${APP_HOME}/server/ece493_2026w_group09}"

echo "==> Updating apt package index"
apt-get update

echo "==> Installing base packages"
apt-get install -y ca-certificates curl git gnupg lsb-release ufw

if command -v docker >/dev/null 2>&1; then
  echo "==> Docker already installed; skipping Docker package install"
else
  echo "==> Installing Docker Engine and Compose plugin"
  install -m 0755 -d /etc/apt/keyrings
  if [[ ! -f /etc/apt/keyrings/docker.gpg ]]; then
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    chmod a+r /etc/apt/keyrings/docker.gpg
  fi

  ARCH="$(dpkg --print-architecture)"
  CODENAME="$(. /etc/os-release && echo "${VERSION_CODENAME}")"
  echo "deb [arch=${ARCH} signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu ${CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list

  apt-get update
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  systemctl enable docker
  systemctl start docker
fi

echo "==> Adding ${APP_USER} to docker group"
usermod -aG docker "${APP_USER}"

echo "==> Creating deploy directory ${APP_DIR}"
mkdir -p "${APP_DIR}"
chown -R "${APP_USER}:${APP_USER}" "${APP_DIR}"

echo "==> Configuring firewall (UFW)"
if ufw app info OpenSSH >/dev/null 2>&1; then
  ufw allow OpenSSH
elif ufw app info "OpenSSH Server" >/dev/null 2>&1; then
  ufw allow "OpenSSH Server"
elif ss -ltn "( sport = :22 )" 2>/dev/null | grep -q LISTEN; then
  # Some distros do not ship an OpenSSH UFW profile even when sshd is active.
  ufw allow 22/tcp
else
  echo "WARN: No OpenSSH UFW profile found and sshd does not appear active; skipping SSH firewall rule."
fi
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "==> Bootstrap complete"
echo
echo "Next steps:"
echo "1) Reconnect your terminal session (or run: newgrp docker)"
echo "2) git clone your repo into ${APP_DIR} (or move existing checkout there)"
echo "3) cp deploy/production/backend.env.example deploy/production/backend.env"
echo "4) cp deploy/production/neo4j.env.example deploy/production/neo4j.env"
echo "5) Edit those files with real secrets"
echo "6) docker compose -f docker-compose.production.yml up -d --build"

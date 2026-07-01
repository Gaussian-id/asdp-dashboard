# Oracle VPS Deployment Guide

**Date:** 2026-07-01
**Scope:** Deploy Oracle Free 23ai (schema + procedures + seed data) to VPS. Connection from app to VPS Oracle = separate doc, later.
**Style note:** Terse caveman prose for explain. Commands stay exact, copy-paste ready. No skip steps.

---

## 0. What You Need Before Start

Checklist. Get all before step 1.

- [ ] VPS access: SSH key or password, root or sudo user
- [ ] VPS spec min: 2 vCPU, 4GB RAM, 20GB free disk (Oracle Free need this, no less)
- [ ] VPS OS: Ubuntu 22.04/24.04 LTS (commands below assume this — RHEL/Debian differ slightly)
- [ ] 3 files from this repo, ready to upload:
  - `oracle/schema.sql`
  - `oracle/procedures.sql`
  - `oracle/seed.sql`
- [ ] Port 1521 open on VPS firewall (only to trusted IP — never `0.0.0.0/0` open to world)

---

## 1. Connect to VPS, Update System

```bash
ssh <user>@<vps-ip>
sudo apt update && sudo apt upgrade -y
```

Wait finish. Reboot if kernel updated:

```bash
sudo reboot
```

Reconnect after reboot before next step.

---

## 2. Install Docker Engine

Oracle run in Docker container. VPS need Docker first.

```bash
# Remove old docker if exist (avoid conflict)
sudo apt remove -y docker docker-engine docker.io containerd runc 2>/dev/null || true

# Install prereqs
sudo apt install -y ca-certificates curl gnupg

# Add Docker official GPG key
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

# Add Docker repo
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Install Docker
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Let your user run docker without sudo (optional, re-login needed after)
sudo usermod -aG docker $USER
```

Verify install work:

```bash
docker --version
docker run hello-world
```

See "Hello from Docker!" → good. Move next step.

---

## 3. Make Persistent Storage Dir

**Critical step. Skip this = lose all data on container restart/recreate.**

Oracle data files live inside container by default. Container gone = data gone. Fix: mount host dir as volume.

```bash
sudo mkdir -p /opt/oracle-aps/oradata
sudo chown -R 54321:54321 /opt/oracle-aps/oradata
```

`54321` = UID/GID Oracle image run as internally. Must match or container fail permission.

---

## 4. Pull Oracle Free Image

```bash
docker pull gvenzl/oracle-free:full-faststart
```

Image size ~2-3GB compressed. Slow VPS network = wait longer. `full-faststart` variant = pre-built DB, starts in ~30sec instead of ~5min.

---

## 5. Run Oracle Container (Persistent + Auto-Restart)

```bash
docker run -d \
  --name oracle-aps \
  --restart unless-stopped \
  -p 1521:1521 \
  -e ORACLE_PASSWORD=<STRONG_PASSWORD_HERE> \
  -v /opt/oracle-aps/oradata:/opt/oracle/oradata \
  --health-cmd "healthcheck.sh" \
  --health-interval=10s \
  --health-timeout=5s \
  --health-retries=30 \
  gvenzl/oracle-free:full-faststart
```

**Replace `<STRONG_PASSWORD_HERE>` with real strong password.** This become the `SYSTEM` account password. Write it down safe (password manager), you need it step 7.

`--restart unless-stopped` = container auto-start on VPS reboot. `-v ...` = data survive container delete/recreate (data outside container now).

---

## 6. Wait for Healthy Status

```bash
docker logs -f oracle-aps
```

Watch until you see:

```text
DATABASE IS READY TO USE!
```

Ctrl+C to stop watching log (container keep running in background).

Double check health:

```bash
docker inspect --format="{{.State.Health.Status}}" oracle-aps
```

Must say `healthy`. If say `starting` still, wait more, check again. If say `unhealthy`, check logs for error, fix, retry from step 5 (delete container first: `docker rm -f oracle-aps`).

---

## 7. Upload SQL Files to VPS

From your **local machine** (not VPS), run:

```bash
scp "oracle/schema.sql" "oracle/procedures.sql" "oracle/seed.sql" <user>@<vps-ip>:/tmp/
```

Confirm files landed on VPS:

```bash
ssh <user>@<vps-ip> "ls -la /tmp/*.sql"
```

Must see 3 files: `schema.sql`, `procedures.sql`, `seed.sql`.

---

## 8. Create Application User (`APS_USER`)

Back on VPS, run:

```bash
docker exec -i oracle-aps sqlplus -s system/<STRONG_PASSWORD_HERE>@FREE <<'SQL'
CREATE USER APS_USER IDENTIFIED BY "<ANOTHER_STRONG_PASSWORD>" DEFAULT TABLESPACE USERS TEMPORARY TABLESPACE TEMP;
GRANT DBA TO APS_USER;
COMMIT;
EXIT;
SQL
```

Replace both password placeholders with real values. `APS_USER` password separate from `SYSTEM` password — write both down.

Expect output: `User created.` then `Grant succeeded.` then `Commit complete.`

---

## 9. Copy SQL Into Container, Run in Order

**Order matter. Schema first, procedures second, seed last. Never skip order.**

```bash
docker cp /tmp/schema.sql     oracle-aps:/tmp/schema.sql
docker cp /tmp/procedures.sql oracle-aps:/tmp/procedures.sql
docker cp /tmp/seed.sql       oracle-aps:/tmp/seed.sql

docker exec oracle-aps bash -c "sqlplus -s APS_USER/<ANOTHER_STRONG_PASSWORD>@FREE @/tmp/schema.sql"
docker exec oracle-aps bash -c "sqlplus -s APS_USER/<ANOTHER_STRONG_PASSWORD>@FREE @/tmp/procedures.sql"
docker exec oracle-aps bash -c "sqlplus -s APS_USER/<ANOTHER_STRONG_PASSWORD>@FREE @/tmp/seed.sql"
```

Expect:

- `schema.sql` → many `PL/SQL procedure successfully completed.` lines (creates 11 tables + 12 indexes)
- `procedures.sql` → 7× `Procedure created.` (zero `Warning: Procedure created with compilation errors.` — if you see warning, stop, check error, do not continue)
- `seed.sql` → many `1 row created.` + `PL/SQL procedure successfully completed.` (master data + 65 service orders)

---

## 10. Verify Deployment

Run row-count check:

```bash
docker exec oracle-aps bash -c "sqlplus -s APS_USER/<ANOTHER_STRONG_PASSWORD>@FREE" <<'SQL'
SET PAGESIZE 30
SELECT 'M_REGION' AS "Table", COUNT(*) AS "Rows" FROM M_REGION
UNION ALL SELECT 'M_BRANCH',         COUNT(*) FROM M_BRANCH
UNION ALL SELECT 'M_PORT',           COUNT(*) FROM M_PORT
UNION ALL SELECT 'M_SHIP',           COUNT(*) FROM M_SHIP
UNION ALL SELECT 'M_SERVICE_TYPE',   COUNT(*) FROM M_SERVICE_TYPE
UNION ALL SELECT 'DOCK_AVAILABILITY',COUNT(*) FROM DOCK_AVAILABILITY
UNION ALL SELECT 'T_SERVICE_ORDER',  COUNT(*) FROM T_SERVICE_ORDER
UNION ALL SELECT 'T_INVOICE',        COUNT(*) FROM T_INVOICE
UNION ALL SELECT 'T_INVOICE_DETAIL', COUNT(*) FROM T_INVOICE_DETAIL
UNION ALL SELECT 'T_BERTHING_EVENT', COUNT(*) FROM T_BERTHING_EVENT
ORDER BY 1;
EXIT;
SQL
```

Expected numbers (must match exact):

| Table | Rows |
|---|---|
| DOCK_AVAILABILITY | 6 |
| M_BRANCH | 3 |
| M_PORT | 3 |
| M_REGION | 2 |
| M_SERVICE_TYPE | 3 |
| M_SHIP | 12 |
| T_BERTHING_EVENT | 65 |
| T_INVOICE | 65 |
| T_INVOICE_DETAIL | 130 |
| T_SERVICE_ORDER | 65 |

Numbers not match → something skipped or fail silent step 9. Re-check step 9 output for error, re-run failed script only (safe, all scripts idempotent).

Also test one stored procedure actually work:

```bash
docker exec oracle-aps bash -c "sqlplus -s APS_USER/<ANOTHER_STRONG_PASSWORD>@FREE" <<'SQL'
SET SERVEROUTPUT ON
DECLARE
  c SYS_REFCURSOR;
  v_dockType VARCHAR2(20); v_label VARCHAR2(50);
  v_occ NUMBER; v_tot NUMBER; v_prod NUMBER; v_rev NUMBER; v_trend NUMBER; v_kapal NUMBER;
BEGIN
  GET_KPI_SANDAR(p_result => c);
  LOOP
    FETCH c INTO v_prod, v_rev, v_trend, v_kapal, v_dockType, v_label, v_occ, v_tot;
    EXIT WHEN c%NOTFOUND;
    DBMS_OUTPUT.PUT_LINE(v_dockType || ' | ' || v_occ || '/' || v_tot);
  END LOOP;
  CLOSE c;
END;
/
EXIT;
SQL
```

Expect 2 lines output: `EKSEKUTIF | 3/6` and `REGULER | 9/12`. Match = deployment good.

---

## 11. Firewall — Restrict Port 1521

**Never leave 1521 open to whole internet.** Only allow app server IP.

```bash
sudo ufw allow from <APP_SERVER_IP> to any port 1521 proto tcp
sudo ufw enable
sudo ufw status
```

Replace `<APP_SERVER_IP>` with real IP of machine/server that run the Next.js app. If app run same VPS (not recommended for prod, fine for workshop), use `127.0.0.1` only, skip opening port externally at all.

---

## 12. Confirm Survives Reboot

Test this now, not later when surprise happen.

```bash
sudo reboot
```

Wait ~1min, reconnect:

```bash
ssh <user>@<vps-ip>
docker ps --filter name=oracle-aps
```

Must show `oracle-aps` status `Up ... (healthy)` automatically, no manual `docker start` needed. `--restart unless-stopped` from step 5 do this job.

If not auto-start, check Docker service itself enabled on boot:

```bash
sudo systemctl enable docker
sudo systemctl status docker
```

---

## 13. Backup Strategy (Minimum Viable)

Data lives at `/opt/oracle-aps/oradata` on VPS host now (step 3). Backup = copy that dir.

```bash
# Stop container first (avoid backup mid-write corruption)
docker stop oracle-aps

# Backup
sudo tar -czf /opt/oracle-aps-backup-$(date +%Y%m%d).tar.gz -C /opt/oracle-aps oradata

# Restart
docker start oracle-aps
```

Move `.tar.gz` off VPS (download to local, or push to S3/other storage) — backup useless if stay same disk that could fail.

Restore (disaster recovery) = extract tar back to `/opt/oracle-aps/oradata`, fix ownership (`chown -R 54321:54321`), `docker start oracle-aps`.

> Production-grade backup (RMAN, point-in-time recovery) = out of scope this doc. This minimum-viable only for workshop/demo VPS.

---

## 14. Troubleshooting — Errors Already Seen Before

| Symptom | Cause | Fix |
|---|---|---|
| `Warning: Procedure created with compilation errors` | PL/SQL syntax error in `procedures.sql` | Run `SELECT NAME, LINE, TEXT FROM USER_ERRORS ORDER BY NAME, LINE;` as `APS_USER`, read exact line, fix, re-run script |
| `listen EADDRINUSE :::1521` (on app side, not VPS) | Something else already bound port | `sudo lsof -i :1521` on VPS, kill conflicting process, or change `-p` mapping |
| `ORA-01017: invalid username/password` | Wrong password in `sqlplus` command | Re-check password typed exact — no trailing space, correct case |
| Container `unhealthy` forever | Not enough RAM/disk on VPS | Check `free -h` and `df -h` — Oracle Free need min 2GB RAM free, 10GB+ disk free |
| `permission denied` on `/opt/oracle-aps/oradata` | Ownership wrong | Re-run `sudo chown -R 54321:54321 /opt/oracle-aps/oradata`, restart container |
| Data gone after `docker rm` + re-create container | Forgot `-v` volume mount | Always include `-v /opt/oracle-aps/oradata:/opt/oracle/oradata` on every `docker run` |
| `0 rows created` on re-run `seed.sql` | Normal — script idempotent, rows already exist | Not error. Check row counts (step 10) still correct |

---

## 15. Final Checklist

- [ ] Docker installed, `docker run hello-world` work
- [ ] `/opt/oracle-aps/oradata` created, owned by `54321:54321`
- [ ] `oracle-aps` container running, `healthy` status
- [ ] `APS_USER` created with `DBA` role
- [ ] `schema.sql`, `procedures.sql`, `seed.sql` ran in that order, zero compile warnings
- [ ] Row counts match table in step 10
- [ ] `GET_KPI_SANDAR` test procedure call return correct 2 rows
- [ ] Firewall restrict port 1521 to trusted IP only (not `0.0.0.0/0`)
- [ ] Reboot test passed — container auto-restart, still healthy
- [ ] First backup taken, moved off-VPS

All checked = VPS Oracle deployment done. App connection setup (pointing `ORACLE_HOST` env var at VPS IP, TLS/wallet if needed, connection pooling from remote) = next doc, later.

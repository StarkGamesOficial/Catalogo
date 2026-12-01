#!/usr/bin/env python3
"""Sincroniza os dados de contas do catálogo oficial para o Catálogo Exclusivo."""
from pathlib import Path
import re
import sys

ROOT = Path(".")
OFFICIAL = ROOT / "index.html"
PERSONAL = ROOT / "pessoal" / "index.html"

def extract_accounts(source: str, label: str):
    start_token = "const accounts = ["
    start = source.find(start_token)
    if start < 0:
        raise RuntimeError(f"Não encontrei '{start_token}' em {label}.")
    end = source.find("\n    ];", start)
    if end < 0:
        raise RuntimeError(f"Não encontrei o fechamento da lista de contas em {label}.")
    end += len("\n    ];")
    return start, end, source[start:end]

official = OFFICIAL.read_text(encoding="utf-8")
personal = PERSONAL.read_text(encoding="utf-8")

_, _, accounts = extract_accounts(official, str(OFFICIAL))
p_start, p_end, _ = extract_accounts(personal, str(PERSONAL))

# As imagens ficam na raiz do repositório. Como a página pessoal está em
# /pessoal/, seus caminhos precisam subir um diretório.
accounts = re.sub(
    r'(imgUrl\s*:\s*["\'])(?!\.\./|https?://)([^"\']+)(["\'])',
    lambda m: m.group(1) + "../" + m.group(2) + m.group(3),
    accounts,
)

refs = re.findall(r'ref\s*:\s*["\']([^"\']+)["\']', accounts)
if not refs:
    raise RuntimeError("A lista oficial foi encontrada, mas nenhum anúncio foi identificado.")
if len(refs) != len(set(refs)):
    raise RuntimeError("Há referências duplicadas na lista oficial; sincronização cancelada.")

updated = personal[:p_start] + accounts + personal[p_end:]
if updated == personal:
    print("Catálogo Exclusivo já está sincronizado; nenhuma alteração necessária.")
    sys.exit(0)

PERSONAL.write_text(updated, encoding="utf-8")
print(f"Catálogo Exclusivo sincronizado: {len(refs)} anúncios.")

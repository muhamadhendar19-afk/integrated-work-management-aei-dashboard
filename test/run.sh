#!/bin/bash
# Jalankan semua tes secara paralel.
cd "$(dirname "$0")"; d=$(mktemp -d); node backend.test.js >$d/0 2>&1 & p0=$!
ps=($p0); for i in 1 2 3 4; do PART=$i node ui.test.js >$d/$i 2>&1 & ps+=($!); done
rc=0; for i in 0 1 2 3 4; do wait ${ps[$i]} || rc=1; echo "== bagian $i"; grep -v '^  ok' $d/$i; done; exit $rc

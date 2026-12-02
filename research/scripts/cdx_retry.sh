# Enumerate archived upsc.gov.in CAPF files by filename prefix (Wayback CDX), politely.
out="$1"; : > "$out"
for pre in AnsKey-CAPF AnsKey_CAPF Ans-Key-CAPF AnswerKey-CAPF AK-CAPF QP-CAPF QP_CAPF CAPF-2016 CAPF-2017 CAPF-2019 CAPF-2020 CAPF-2021 CAPF_2016 CAPF_2019 CAPF_2020 CAPF_2021 CAPF-AC CAPF_AC CAPFAC CAPF-ACs CAPF_ACs QP-CPF CAPF20 GAI-CAPF CPF; do
  for t in 1 2 3; do
    r=$(curl -s --max-time 120 "http://web.archive.org/cdx/search/cdx?url=upsc.gov.in/sites/default/files/${pre}&matchType=prefix&fl=original&collapse=urlkey")
    if echo "$r" | grep -q '<html'; then sleep 30; continue; fi
    echo "# $pre ok" >> "$out"; echo "$r" >> "$out"; break
  done
  sleep 8
done
echo DONE >> "$out"

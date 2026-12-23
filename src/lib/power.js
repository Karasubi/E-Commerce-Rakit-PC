// TDP estimate and PSU guidance for a build.
// Rules kept from the original draft:
//   recommendedPsu = ceil(rawTdp * 1.25 / 50) * 50
//   a PSU is safe when its capacity covers rawTdp + a 25% margin.
export function computePower(lines) {
  const rawTdp = lines.reduce((sum, line) => sum + (line.product.tdp || 0) * line.qty, 0);
  const psuCapacity = lines.reduce(
    (sum, line) => sum + (line.product.isPsu ? (line.product.psuCapacity || 0) * line.qty : 0),
    0,
  );
  const recommendedPsu = rawTdp > 0 ? Math.ceil((rawTdp * 1.25) / 50) * 50 : 0;

  let statusText = 'Belum ada PSU';
  let tone = 'neutral';
  let marginPct = null;
  let marginText = '—';
  let meterPct = 0;
  let note = '';

  if (psuCapacity > 0) {
    marginPct = ((psuCapacity - rawTdp) / psuCapacity) * 100;
    const safe = rawTdp === 0 || psuCapacity >= recommendedPsu;
    tone = safe ? 'ok' : 'warn';
    statusText = safe ? 'Aman' : 'Kurang';
    marginText = marginPct >= 0 ? `${Math.round(marginPct)}% tersisa` : `Kurang ${Math.ceil(Math.abs(marginPct))}%`;
    meterPct = Math.min(100, Math.max(0, (rawTdp / psuCapacity) * 100));
    if (rawTdp === 0) {
      note = `PSU ${psuCapacity} W siap. Tambahkan komponen berdaya untuk melihat estimasi beban.`;
    } else if (safe) {
      const spare = psuCapacity - rawTdp;
      note = `Sisa daya ${spare} W memberi ruang untuk lonjakan beban dan upgrade kecil. Rekomendasi minimum ${recommendedPsu} W sudah terpenuhi.`;
    } else {
      const missing = Math.max(0, recommendedPsu - psuCapacity);
      note = `Rekomendasi minimum ${recommendedPsu} W untuk margin aman 25%. Tambah minimal ${missing} W kapasitas PSU, atau pilih PSU yang lebih besar.`;
    }
  } else if (rawTdp > 0) {
    meterPct = Math.min(100, Math.max(0, (rawTdp / recommendedPsu) * 100));
    note = `Belum ada PSU di rakitan. Tambahkan PSU berkapasitas minimal ${recommendedPsu} W agar estimasi TDP ${rawTdp} W memiliki margin aman 25%.`;
  } else {
    note = 'Tambahkan komponen berdaya untuk menghitung estimasi TDP dan rekomendasi PSU.';
  }

  return { rawTdp, psuCapacity, recommendedPsu, marginPct, marginText, meterPct, statusText, tone, note };
}

export const WA_NUMBER = '628127535396';
export const WA_DISPLAY = '+62 812-7535-396';

export const waUrl = (text = 'Halo Saga Gemilang, saya ingin diskusi harga dan pemesanan.') =>
  `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;

export const rupiah = (n: number) => 'Rp ' + n.toLocaleString('id-ID');

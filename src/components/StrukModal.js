import React from 'react';
import './StrukModal.css';
import { QumraWebUsbPrinter } from '@qumra/webusb';

// Instance printer dibuat sekali di luar komponen
const printer = new QumraWebUsbPrinter();

const StrukModal = ({ showModal, onClose, data }) => {
  if (!showModal) return null;

  // Fungsi format tanggal
  const formatDateTime = (date) => {
    const options = {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    };
    return new Date(date).toLocaleDateString('id-ID', options);
  };

  // Fungsi format rupiah
  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(angka);
  };

  const strukData = data;

  const {
    namaToko,
    alamat='Jl. Wisma Buana Indah Sagulung',
    notelp='0877-8649-2761',
    namaKasir,
    noAntrian,
    formatNoAntrian,
    namaPemesan,
    tanggalPemesanan,
    type,
    pesanan,
    total,
    penutup1='Terima kasih telah memesan!',
    penutup2='Harap cek kembali orderan',
    penutup3='Selamat Menikmati 😊',
  } = strukData;

// ===== FUNGSI CETAK VIA WEBUSB =====
const handleWebUSBPrint = async () => {
  try {
    // Hubungkan ke printer (harus dipicu klik pengguna)
    await printer.connect();

    // Lebar kertas 58mm ≈ 32 karakter
    const LINE_WIDTH = 32;

    const center = (text) => {
      const t = String(text || '');
      if (t.length >= LINE_WIDTH) return t.substring(0, LINE_WIDTH);
      const pad = Math.floor((LINE_WIDTH - t.length) / 2);
      return ' '.repeat(pad > 0 ? pad : 0) + t;
    };

    const leftRight = (left, right) => {
      const l = String(left || '');
      const r = String(right || '');
      const space = LINE_WIDTH - l.length - r.length;
      return l + ' '.repeat(space > 0 ? space : 1) + r;
    };

    // Format angka tanpa "Rp" untuk hemat karakter di kertas 58mm
    const num = (v) => Number(v || 0).toLocaleString('id-ID');
    const line = '-'.repeat(LINE_WIDTH) + '\n';

    let receipt = '';

    // ===== HEADER =====
    receipt += center(namaToko) + '\n';
    receipt += center(alamat) + '\n';
    receipt += center('Telp: ' + notelp) + '\n';
    receipt += '\n';
    receipt += center(`No Antrian: ${noAntrian}`) + '\n';
    receipt += line;

    // ===== INFO TRANSAKSI =====
    receipt += `No. Antrian : ${formatNoAntrian}\n`;
    receipt += `Kasir       : ${namaKasir}\n`;
    receipt += `Pemesan     : ${namaPemesan}\n`;
    receipt += `Tanggal     : ${formatDateTime(tanggalPemesanan)}\n`;
    receipt += line;

    // ===== DAFTAR BELANJA (sesuai type A / B) =====
    if (type == 'A') {
      if (Array.isArray(pesanan) && pesanan.length > 0) {
        pesanan.forEach((item, index) => {
          // baris menu
          receipt += `${item.product.Nama}\n`;
          receipt += leftRight(
            `  ${item.jumlah} x ${num(item.product.Harga)}`,
            num(item.product.Harga * item.jumlah)
          ) + '\n';

          // baris topping
          if (Array.isArray(item.toppings) && item.toppings.length > 0) {
            item.toppings.forEach((top, j) => {
              receipt += leftRight(
                `  + ${top.topping.Nama} (${top.jumlah_top}x${num(top.topping.Harga)})`,
                num(top.total_harga_top)
              ) + '\n';
            });
          }
        });
      } else {
        receipt += 'Tidak ada pesanan\n';
      }
    } else if (type == 'B') {
      if (Array.isArray(pesanan) && pesanan.length > 0) {
        pesanan.forEach((item, i) => {
          // baris menu (harga satuan = (Total_harga - Total_harga_top) / Jumlah_pesn)
          const hargaSatuan =
            (Number(item.Total_harga) - Number(item.Total_harga_top)) /
            Number(item.Jumlah_pesn || 1);

          receipt += `${item.Pesanan}\n`;
          receipt += leftRight(
            `  ${item.Jumlah_pesn} x ${num(hargaSatuan)}`,
            num(Number(item.Total_harga) - Number(item.Total_harga_top))
          ) + '\n';

          // baris topping (bisa lebih dari satu)
          if (Array.isArray(item.topping) && item.topping.length > 0) {
            item.topping.forEach((top, j) => {
              const hargaTopSatuan =
                Number(top.Total_harga_top) / Number(top.Jumlah_top || 1);
              receipt += leftRight(
                `  + ${top.Topping} (${top.Jumlah_top}x${num(hargaTopSatuan)})`,
                num(top.Total_harga_top)
              ) + '\n';
            });
          }
        });
      } else {
        receipt += 'Tidak ada pesanan\n';
      }
    }

    // ===== TOTAL =====
    receipt += line;
    receipt += leftRight('TOTAL', num(total)) + '\n';
    receipt += leftRight('Tunai', num(total)) + '\n';
    receipt += leftRight('Kembali', '0') + '\n';
    receipt += '\n';

    // ===== FOOTER =====
    receipt += center(penutup1) + '\n';
    receipt += center(penutup2) + '\n';
    receipt += center(penutup3) + '\n';
    receipt += '\n\n\n';
    receipt += '\x1D\x56\x00'; // Potong kertas

    const dataBytes = new TextEncoder().encode(receipt);
    await printer.print(dataBytes);

    alert('✅ Berhasil dicetak via USB!');
  } catch (err) {
    console.error(err);
    alert(`❌ Gagal mencetak via USB: ${err.message}`);
  }
};


  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>

        <div className="struk-container">
          {/* Header - Nama Toko */}
          <div className="struk-header">
            <h2>{namaToko}</h2>
            <p>{alamat}</p>
            <p>Telp: {notelp}</p>
            <p>
              No antri:{' '}
              <span style={{ fontSize: '3em', fontWeight: 'bold' }}>{noAntrian}</span>
            </p>
            <div className="line-dashed"></div>
          </div>

          {/* Info Transaksi */}
          <div className="info-transaksi">
            <div className="info-row">
              <span>No. Antrian</span>
              <span><strong>{formatNoAntrian}</strong></span>
            </div>
            <div className="info-row">
              <span>Kasir</span>
              <span>{namaKasir}</span>
            </div>
            <div className="info-row">
              <span>Pemesan</span>
              <span>{namaPemesan}</span>
            </div>
            <div className="info-row">
              <span>Tanggal</span>
              <span>{formatDateTime(tanggalPemesanan)}</span>
            </div>
          </div>

          <div className="line-dashed"></div>

          {/* Daftar Belanja */}
          <div className="belanja-section">
            <div className="belanja-header">
              <span className="col-item">Nama Barang</span>
              <span className="col-qty">Qty</span>
              <span className="col-price">Harga</span>
              <span className="col-subtotal">Total</span>
            </div>

            {type == 'A' ? (
                Array.isArray(pesanan) && pesanan.length > 0 ? (
                  pesanan.map((item, index) => (
                    <React.Fragment key={`menu-${index}`}>
                      {/* baris menu */}
                      <div className="belanja-item">
                        <span className="col-item">{item.product.Nama}</span>
                        <span className="col-qty">{item.jumlah}</span>
                        <span className="col-price">{formatRupiah(item.product.Harga)}</span>
                        <span className="col-subtotal">{formatRupiah(item.product.Harga * item.jumlah)}</span>
                      </div>

                      {/* baris topping */}
                      {Array.isArray(item.toppings) && item.toppings.length > 0 &&
                        item.toppings.map((top, j) => (
                          <div key={`top-${index}-${j}`} className="belanja-item belanja-item-topping">
                            <span className="col-item">+ {top.topping.Nama}</span>
                            <span className="col-qty">{top.jumlah_top}</span>
                            <span className="col-price">{formatRupiah(top.topping.Harga)}</span>
                            <span className="col-subtotal">{formatRupiah(top.total_harga_top)}</span>
                          </div>
                        ))}
                    </React.Fragment>
                  ))
                ) : (
                  <div>Tidak ada pesanan</div>
                )
                
            ) : type == 'B' ? (
                pesanan.length > 0 ? (
                  pesanan.map((item, i) => (
                    <div key={i} className="belanja-item-group">
                      {/* baris menu */}
                      <div className="belanja-item">
                        <span className="col-item">{item.Pesanan}</span>
                        <span className="col-qty">{item.Jumlah_pesn}</span>
                        <span className="col-price">{formatRupiah((item.Total_harga - item.Total_harga_top) / item.Jumlah_pesn )}</span>
                        <span className="col-subtotal">{formatRupiah(item.Total_harga - item.Total_harga_top)}</span>
                      </div>

                      {/* baris topping (bisa lebih dari satu) */}
                      {Array.isArray(item.topping) && item.topping.length > 0 &&
                        item.topping.map((top, j) => (
                          <div key={j} className="belanja-item belanja-item-topping">
                            <span className="col-item">+ {top.Topping}</span>
                            <span className="col-qty">{top.Jumlah_top}</span>
                            <span className="col-price">{formatRupiah(top.Total_harga_top / top.Jumlah_top)}</span>
                            <span className="col-subtotal">{formatRupiah(top.Total_harga_top)}</span>
                          </div>
                          
                        ))}
                    </div>
                  ))
                ) : (
                  <div>Tidak ada pesanan</div>
                )     
            ) : null}

          </div>

          <div className="line-dashed"></div>

          {/* Total */}
          <div className="total-section">
            <div className="total-row">
              <span><strong>TOTAL</strong></span>
              <span><strong>{formatRupiah(total)}</strong></span>
            </div>
            <div className="total-row">
              <span>Tunai</span>
              <span>{formatRupiah(total)}</span>
            </div>
            <div className="total-row">
              <span>Kembali</span>
              <span>Rp 0</span>
            </div>
          </div>

          <div className="line-dashed"></div>

          {/* Footer */}
          <div className="footer-struk">
            <p>{penutup1}</p>
            <p>{penutup2}</p>
            <p>{penutup3}</p>
            {/* <p>Harap cek kembali orderan</p>
            <p>Selamat Menikmati😊</p> */}

            <div className="button-group">
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}> 
                <button onClick={handleWebUSBPrint} className="btn-print">
                  🖨️ Cetak (USB)
                </button>
                <button onClick={onClose} className="btn-close" >
                  X
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StrukModal;

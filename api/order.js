// Buyurtmani qabul qilib, Telegram botga yuboradi.
// Kerakli sozlamalar (Vercel > Settings > Environment Variables):
//   TELEGRAM_BOT_TOKEN - @BotFather bergan kalit
//   TELEGRAM_CHAT_ID   - buyurtma boradigan chat (bir nechta bo'lsa vergul bilan)

// Narxlar serverda ham saqlanadi: brauzerdan kelgan narxga ishonilmaydi.
const MENU = {
  osh: ["To'y oshi", 45000],
  shorva: ["Sho'rva", 32000],
  manti: ['Manti (4 dona)', 36000],
  shashlik: ['Shashlik', 22000],
  lagmon: ["Lag'mon", 34000],
  achchiq: ['Achchiq-chuchuk', 15000],
  shakarob: ['Shakarob', 14000],
  olivye: ['Olivye', 20000],
  non: ['Tandir non', 5000],
  choy: ["Ko'k choy (choynak)", 8000],
  kompot: ['Kompot (1 l)', 15000],
};

const fmt = (n) => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + " so'm";
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Faqat POST' });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chats = (process.env.TELEGRAM_CHAT_ID || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!token || !chats.length) {
    return res.status(503).json({ ok: false, error: "Bot hali sozlanmagan. Kafega telefon orqali bog'laning." });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ ok: false, error: "Noto'g'ri so'rov" });
  }

  const name = clean(body.name, 60);
  const phone = clean(body.phone, 30);
  const address = clean(body.address, 200);
  const note = clean(body.note, 300);

  if (name.length < 2) return res.status(400).json({ ok: false, error: 'Ismingizni yozing.' });
  if (phone.replace(/\D/g, '').length < 9) return res.status(400).json({ ok: false, error: "Telefon raqamni to'liq yozing." });
  if (address.length < 3) return res.status(400).json({ ok: false, error: 'Manzilni yozing.' });

  const items = body.items && typeof body.items === 'object' ? body.items : {};
  const rows = [];
  let total = 0;
  let count = 0;
  for (const [id, q] of Object.entries(items)) {
    const qty = Math.floor(Number(q));
    if (!MENU[id] || !(qty > 0) || qty > 50) continue;
    const [title, price] = MENU[id];
    rows.push(`• ${title} × ${qty} = ${fmt(price * qty)}`);
    total += price * qty;
    count += qty;
  }
  if (!rows.length) return res.status(400).json({ ok: false, error: "Savat bo'sh." });
  if (count > 100) return res.status(400).json({ ok: false, error: "Juda ko'p taom. Telefon orqali buyurtma bering." });

  const time = new Date().toLocaleString('ru-RU', { timeZone: 'Asia/Tashkent' });
  const text = [
    '🛎 Yangi buyurtma (sayt)',
    '',
    ...rows,
    '',
    `Jami: ${fmt(total)}`,
    '',
    `👤 ${name}`,
    `📞 ${phone}`,
    `📍 ${address}`,
    note ? `💬 ${note}` : null,
    `🕒 ${time}`,
  ].filter((l) => l !== null).join('\n');

  try {
    const results = await Promise.all(chats.map((chat_id) =>
      fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id, text }),
      }).then((r) => r.json())
    ));
    if (!results.some((r) => r && r.ok)) {
      console.error('Telegram xatosi:', results.map((r) => r && r.description));
      return res.status(502).json({ ok: false, error: "Buyurtma yuborilmadi. Iltimos, telefon qiling." });
    }
    return res.status(200).json({ ok: true, total });
  } catch (e) {
    console.error('Telegramga ulanib bo\'lmadi:', e.message);
    return res.status(502).json({ ok: false, error: "Buyurtma yuborilmadi. Iltimos, telefon qiling." });
  }
};

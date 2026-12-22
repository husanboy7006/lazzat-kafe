// Sozlash yordamchisi: botga yozgan odamning chat ID raqamini ko'rsatadi.
// Faqat TELEGRAM_CHAT_ID hali qo'yilmagan paytda ishlaydi.
const page = (body) => `<!DOCTYPE html><html lang="uz"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Bot sozlash</title>
<style>body{font:17px/1.6 system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 18px;color:#13213f}
code{background:#eef2fb;padding:3px 8px;border-radius:6px;font-size:20px}h1{font-size:24px}</style></head>
<body>${body}</body></html>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (process.env.TELEGRAM_CHAT_ID) {
    return res.status(200).send(page('<h1>✅ Bot sozlangan</h1><p>Buyurtmalar Telegramga yuboriladi. Bu sahifa endi kerak emas.</p>'));
  }
  if (!token) {
    return res.status(200).send(page('<h1>1-qadam</h1><p>Vercel sozlamalariga <b>TELEGRAM_BOT_TOKEN</b> qo\'shilmagan yoki sayt qayta ishga tushirilmagan (Redeploy).</p>'));
  }
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/getUpdates`).then((x) => x.json());
    if (!r.ok) {
      return res.status(200).send(page('<h1>Token noto\'g\'ri</h1><p>@BotFather bergan kalitni qaytadan nusxalab, Vercel\'da almashtiring.</p>'));
    }
    const seen = new Map();
    for (const u of r.result || []) {
      const chat = (u.message || u.my_chat_member || u.edited_message || {}).chat;
      if (chat) seen.set(chat.id, chat.first_name || chat.title || chat.username || '');
    }
    if (!seen.size) {
      return res.status(200).send(page('<h1>2-qadam</h1><p>Telegramda botingizni oching, <b>Start</b> tugmasini bosing yoki "salom" deb yozing. Keyin bu sahifani yangilang.</p>'));
    }
    const list = [...seen].map(([id, n]) => `<p>${esc(n)}: <code>${esc(id)}</code></p>`).join('');
    return res.status(200).send(page(`<h1>3-qadam</h1><p>Chat ID raqamingiz:</p>${list}<p>Shu raqamni Vercel'ga <b>TELEGRAM_CHAT_ID</b> nomi bilan qo'shing va Redeploy qiling.</p>`));
  } catch (e) {
    return res.status(200).send(page('<h1>Telegramga ulanib bo\'lmadi</h1><p>Birozdan keyin sahifani yangilang.</p>'));
  }
};

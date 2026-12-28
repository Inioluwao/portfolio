// The three pages that api/trousers.js can answer with.
const head = title => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="robots" content="noindex,nofollow">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Libre+Franklin:wght@400;600;700&display=swap">
<link rel="stylesheet" href="/trouser-files/style.css">
</head>`;

exports.signInPage = (base, problem) => `${head(problem ? 'Problem signing in' : 'Sign in')}
<body>
<main class="gate"><h1>Order book</h1>
<form method="post" action="${base}/login">
  <label for="password">Password</label>
  <input id="password" name="password" type="password" autocomplete="current-password" required autofocus${problem ? ' aria-invalid="true" aria-describedby="problem"' : ''}>
  ${problem ? `<p id="problem" class="warn" role="alert">${problem}</p>` : ''}
  <button class="main" type="submit">Sign in</button>
</form></main>
</body>
</html>`;

exports.setupPage = missing => `${head('Not ready yet')}
<body>
<main class="gate"><h1>Order book</h1><p>Not ready yet. In Vercel, this still needs ${missing.join(' and ')}. After adding it, redeploy the site.</p></main>
</body>
</html>`;

exports.bookPage = base => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Trouser order book</title>
<meta name="robots" content="noindex,nofollow">
<meta name="referrer" content="same-origin">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Libre+Franklin:wght@400;600;700&display=swap">
<link rel="stylesheet" href="/trouser-files/style.css">
</head>
<body data-base="${base}">
<header class="top"><div class="wrap">
  <h1 id="brand">Order book</h1>
  <button id="add" class="cream" type="button" disabled>Add buyers</button>
</div></header>
<nav class="tabs wrap" aria-label="Sections">
  <a href="#orders" data-tab="orders">Orders</a><a href="#messages" data-tab="messages">Messages</a><a href="#sizes" data-tab="sizes">Sizes</a><a href="#delivery" data-tab="delivery">Delivery</a><a href="#setup" data-tab="setup">Setup</a>
</nav>
<p id="notice" class="wrap notice" role="status" hidden></p>

<main class="wrap" id="view-orders">
  <section id="listpane">
    <div id="stages" class="stages" role="group" aria-label="Show one stage"></div>
    <input id="search" type="search" placeholder="Search name, number or invoice" aria-label="Search orders">
    <p id="demand" class="demand" hidden></p>
    <div id="list"><p class="empty">Opening your orders…</p></div>
  </section>
  <section id="detail" hidden></section>
</main>

<main class="wrap" id="view-messages" hidden></main>
<main class="wrap" id="view-sizes" hidden></main>
<main class="wrap" id="view-delivery" hidden></main>
<main class="wrap" id="view-guide" hidden></main>
<main class="wrap" id="view-setup" hidden></main>

<dialog id="dlg"></dialog>
<div id="toast" role="status" aria-live="polite"></div>

<template id="guide-html">
  <h2>From a comment to a paid pre-order</h2>
  <div class="phase"><h3>First, get their size</h3><p>Nobody pays yet. You need the name, size and colour before you can offer the pre-order.</p></div>
  <ol class="path">
    <li><h4>The buyer comments 2027</h4><p><b>You:</b> reply under the comment with the ready line, asking for a message. That way the chat is theirs and stays open.</p><p><b>Recorded:</b> paste the TikTok names into Add buyers, one per line. They go in as Interested.</p></li>
    <li><h4>The buyer messages you</h4><p><b>You:</b> open the name here and send "Ask for the size". It says how to measure a pair that already fits, with a short form to copy and fill in.</p><p><b>Recorded:</b> the date you asked, so the book can tell you who went quiet after two days.</p></li>
    <li><h4>The buyer sends the measurements</h4><p><b>You:</b> copy the reply and paste it into the order. The book reads the numbers and warns you if one looks wrong. You can also type them in.</p><p><b>Recorded:</b> waist, hip, thigh, inside leg, fit, colour, state and city. Tick the box if they said yes to messages. The order moves to Size in.</p></li>
    <li><h4>If pre-orders aren't open yet</h4><p><b>You:</b> send "Confirm the size". Then nothing until you open them.</p><p><b>Recorded:</b> the totals by colour and size above your order list. Use them to decide which fabric to buy.</p></li>
  </ol>
  <div class="phase"><h3>Then take the pre-order</h3><p>Fill in your price, days to make a pair and bank account in Setup, then turn on "Pre-orders are open". Every buyer whose size is in then shows "Offer the pre-order".</p></div>
  <ol class="path" start="5">
    <li><h4>The buyer says yes</h4><p><b>You:</b> send "Offer the pre-order" first. It gives the price and the days to make a pair, says the pictures are AI, and promises their money back if you miss the date. When they say yes, tap Make the invoice. The delivery fee comes from the buyer's state, and the number, items, total, account and ready time fill in by themselves. The invoice says if the pair comes to the door or waits at a courier's centre. Send the message, and attach the PDF if they want one.</p><p><b>Recorded:</b> the invoice exactly as sent. If you change the order later, the book asks you to update it.</p></li>
    <li><h4>The buyer pays</h4><p><b>You:</b> open your bank app and look for the invoice number and the amount. Never go by a screenshot. Then tap Record the payment.</p><p><b>Recorded:</b> amount, date and ready date. The invoice becomes a receipt.</p></li>
    <li><h4>The tailor makes it</h4><p><b>You:</b> send the tailor's sheet, collect the pair a few days early and measure it against the sheet.</p><p><b>Recorded:</b> the due date. The book tells you when it's close and when it's late.</p></li>
    <li><h4>It goes out and arrives</h4><p><b>You:</b> send the photo, confirm the address, add the waybill number. After it arrives, ask how it fits, then ask for a photo.</p><p><b>Recorded:</b> courier, waybill number and delivery date.</p></li>
  </ol>

  <h2>When something goes wrong</h2>
  <div class="cards">
    <div><h3>Nobody pays</h3><p>You get a nudge to remind them after 24 hours. When the time on the invoice runs out, cancel the pre-order. The size stays saved.</p></div>
    <div><h3>It doesn't fit</h3><p>Compare the pair with the invoice. If it doesn't match, it's your mistake: fix or remake it and pay for delivery. If it matches, the buyer's number was off: adjust it once for free and the buyer pays for delivery.</p></div>
    <div><h3>They want their money back</h3><p>Before cutting, refund in full. After cutting, you can keep only what the fabric and sewing cost. If you miss the date or the pair is wrong, refund in full.</p></div>
    <div><h3>You're running late</h3><p>Set the new date first. The message offers a choice: wait, or a full refund.</p></div>
  </div>
  <p class="small">These terms are a suggestion, and they print on every invoice. You can change them in Setup. Nigerian law lets a buyer cancel an advance order, with only a reasonable charge kept, and return goods that don't match what was agreed. This is general information and not legal advice.</p>

  <h2>What runs by itself, and what you tap</h2>
  <div class="scroll"><table><thead><tr><th>Step</th><th>Free and automatic</th><th>You tap</th></tr></thead><tbody>
    <tr><td class="name">First WhatsApp message</td><td>WhatsApp Business sends your greeting</td><td>Nothing</td></tr>
    <tr><td class="name">TikTok comment</td><td>Nothing. TikTok doesn't let a comment start an automatic message in Nigeria yet</td><td>Paste one line under the comment</td></tr>
    <tr><td class="name">Size details</td><td>The book reads the reply and checks the numbers</td><td>Copy and paste it here</td></tr>
    <tr><td class="name">Every other message</td><td>Filled in from the order</td><td>Open WhatsApp, then Send</td></tr>
    <tr><td class="name">Invoice and receipt</td><td>Number, items, total, account and PDF</td><td>Send the message, attach the PDF</td></tr>
    <tr><td class="name">Payment</td><td>Nothing. Transfers to Moniepoint aren't matched to orders</td><td>Find the invoice number in the bank app, then record it</td></tr>
    <tr><td class="name">Chasing and due dates</td><td>The book sorts what needs you to the top</td><td>Open the book once a day</td></tr>
  </tbody></table></div>
  <p class="small">To have WhatsApp messages send themselves, you'd need WhatsApp's paid platform. For automatic TikTok replies to messages, you'd need ManyChat on a TikTok business account, or TikTok's own replies on a verified one.</p>

  <h2>Why this setup</h2>
  <div class="scroll"><table><thead><tr><th>Option</th><th>Cost</th><th>Good</th><th>Falls short</th></tr></thead><tbody>
    <tr class="pick"><td class="name">This order book</td><td>Free</td><td>Made for measurements, all messages and invoices in one place, works from a phone</td><td>You press Send yourself</td></tr>
    <tr><td class="name">Google Form and Sheet</td><td>Free</td><td>The form fills the sheet</td><td>A wide sheet is hard on a phone. Invoices need a script or an add-on</td></tr>
    <tr><td class="name">Bumpa</td><td>₦15,000 a quarter</td><td>Online store, stock, invoices and receipts</td><td>I found no place on its plan page for body measurements</td></tr>
    <tr><td class="name">Paystack invoices</td><td>1.5% plus ₦100 a card payment, up to ₦2,000</td><td>Emails the invoice, takes the payment and marks it paid</td><td>Needs the buyer's email. No sizes or tailor stage</td></tr>
  </tbody></table></div>
  <p class="small">Prices were read on 27 December 2026 from Bumpa's and Paystack's own pages. Move to Bumpa when you hold ready made stock. Add a card payment link in Setup if buyers ask for one.</p>
</template>

<script src="/trouser-files/core.js"></script>
<script src="/trouser-files/store.js"></script>
<script src="/trouser-files/app.js"></script>
</body>
</html>`;

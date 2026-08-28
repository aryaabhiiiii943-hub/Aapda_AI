# AapdaAi — team test

Takes about ten minutes. You don't need to install anything.

**Dashboard** → https://aapdaai-dashboard.onrender.com
**WhatsApp** → +1 555 663-4460

> **Both are on a free server that sleeps.** The first page load can take
> 50 seconds. That is not a bug — wait for it before deciding anything is
> broken.

---

## Before you start

**Send any message to the WhatsApp number first** — even just "hi".

WhatsApp does not allow a business to message someone who hasn't messaged them
in the last 24 hours. If you skip this, the system will never be able to reply
to you and it will look broken when it isn't.

---

## Test 1 · Report something as a citizen (WhatsApp)

Send this, in one message:

```
We are 200 people stuck at Patia, no drinking water, 3 injured
```

**Expected within ~15 seconds:**

- [ ] You get a reply confirming it's been passed on
- [ ] You get **one** follow-up question, with options to pick from
- [ ] It does **not** send you a list of questions

Answer the question. Then try sending something vague, like `help`.

- [ ] It asks you what you need, rather than ignoring you

**Try it in Hindi too** — `hum 50 log fanse hue hain, khana nahi hai` should
work the same way.

---

## Test 2 · Report through the website

Dashboard → **Login as Customer** → **Report Incident**.

Fill it in and submit.

- [ ] It asks permission for your location
- [ ] You can attach a photo
- [ ] After submitting, it appears under **My Reports**
- [ ] It does **not** vanish silently

---

## Test 3 · The officer side

Dashboard → **Login as Management Member** (any name, any ID).

You land on **Triage**.

- [ ] The badge top-right says **● live**, not "● demo data"
- [ ] Your report from Test 1 or 2 is in the list
- [ ] Worst incidents are at the top

**Open one incident.** Check that it shows:

- [ ] How many people, how many injured, what they need
- [ ] A **confidence** bar — how sure we are it's real
- [ ] A named unit to send, with distance
- [ ] What to send: litres of water, food packs, ambulances

Now press **Confirm**, then **Dispatch** on a unit.

- [ ] Whoever reported it gets a WhatsApp naming the unit sent

---

## Test 4 · The part nobody else has

This is the one that matters most — please don't skip it.

After dispatching, on the same incident press:

**"Ask reporters: did help reach you?"**

- [ ] The reporter's phone gets a WhatsApp asking if help arrived

Now reply **"no"** from that phone.

- [ ] The incident jumps to the **"Help hasn't arrived"** bucket at the top
- [ ] The **Arrival confirmed** counter stays at zero
- [ ] On the **Live Map**, that circle gets a dashed red ring

Then try again with another incident and reply **"yes"**.

- [ ] It shows as confirmed, and the green counter goes up

**What this is proving:** every other system marks a case "handled" when a
vehicle is dispatched. This one only counts it when someone standing there
says help arrived.

---

## Test 5 · The map

Dashboard → **Live Map**.

- [ ] Real Bhubaneswar streets, no watermark
- [ ] Circles where reports actually came from
- [ ] Red = critical, orange = high, yellow = medium, blue = low
- [ ] Faint circle = we're not sure yet · solid = several people confirmed it
- [ ] Bigger circle = more people
- [ ] You can drag and zoom smoothly, and it stays around Bhubaneswar
- [ ] Clicking a circle opens that incident

---

## What to send back

Please report in this shape — it's much faster to act on than "it's broken":

```
Which test:        3
What I did:        Pressed Dispatch on the Patia incident
What I expected:   Reporter gets a WhatsApp
What happened:     Nothing arrived after 2 minutes
Phone/browser:     Android, Chrome
Time:              9:40 pm
```

Screenshots help a lot. **The time matters** — we can match it against the
server logs.

---

## Known, already on the list — don't report these

- First load is slow (free server sleeping)
- A report with no location doesn't appear on the map
- The video upload button doesn't do anything yet
- It says "Good Morning" at all hours
- **Dashboard** and **Incidents** tabs show the same data as **Triage**

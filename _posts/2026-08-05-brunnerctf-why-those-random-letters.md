---
layout: post
title: "BrunnerCTF Writeup: Crypto & Malware Challenges"
date: 2026-08-05 10:00:00 +0800
categories: [CTF, Crypto, Malware]
tags: [BrunnerCTF, Crypto, Malware, Forensics]
platform: BrunnerCTF
difficulty: Easy
author: dreaith
---
Hello! I played BrunnerCTF and solved three forensics challenges, some basic cryptography, and one OSINT problem. I forgot to document everything along the way, so this writeup only covers the ones I have notes for. Sorry about that!

---

## Why Those Random Letters? (35 pts, Beginner)

**Author:** Emil8250  
**Description:** We found this weird message, left behind the printer:

```
cqsWvloGoWfGsv|LXS4e`YEI4E5EmJuL`ExB2Fuuii`qSV5LoLeUpbnH"W~n
```

> Like everything else in this business, it seems so random?

![Challenge card for "Why those random letters?"](/assets/img/posts/brunnerctf/01-randomletters-card.png)
{: .shadow width="900" }

The challenge comes with `encrypt.py`, which shows exactly how the message was made:

![encrypt.py source, showing the ASCII shift-by-1 plus random confusion character](/assets/img/posts/brunnerctf/02-encrypt-source.png)
{: .shadow width="900" }

```python
import random
import string

plaintext_flag = "brunner{REDACTED}"

def encrypt_flag(plain_flag):
    letters = string.ascii_letters
    encrypted_flag = ""
    for char in plain_flag:
        random_letter_for_confusion = random.choice(letters)
        chars_to_add = chr(ord(char) + 1) + random_letter_for_confusion
        encrypted_flag += chars_to_add
    return encrypted_flag

print(encrypt_flag(plaintext_flag))
```

**How it works:**
- Each real character is shifted **up by 1** in ASCII.
- Right after it, a **random letter** is added as noise.
- So the ciphertext is twice as long as the original.

**Decryption:**
Read the ciphertext two characters at a time. Keep the first character of each pair (the real one), shift it **back down by 1**, and throw away the second (the random one).

```python
def decode_message(encoded_message):
    decoded_message = ""
    i = 0
    while i < len(encoded_message):
        # Get the current character and skip the next random character
        decoded_message += chr(ord(encoded_message[i]) - 1)
        i += 2  # Skip the random letter
    return decoded_message

encoded_message = "cqsWvloGoWfGsv|LXS4e`YEI4E5EmJuL`ExB2Fuuii`qSV5LoLeUpbnH\"W~n"
decoded_message = decode_message(encoded_message)
print(decoded_message)
```

Running it gives:

```bash
$ python3 decrypt.py
brunner{W3_D34lt_w1th_R4nd0m!}
```

**Flag:** `brunner{W3_D34lt_w1th_R4nd0m!}`

---

## Slis (100 pts, Easy–Medium)

**Author:** Bond  
**Description:** Brunnerne likes food 🍽️ and: some like it sHOrT 🥊, so we'll keep it short 😄

**Attachment:** `crypto_slis.zip`

![Challenge card for "Slis"](/assets/img/posts/brunnerctf/04-slis-card.png)
{: .shadow width="900" }

![The slis.py source code, showing the byte-to-integer conversion and the assert statement used to verify the correct flag](/assets/img/posts/brunnerctf/05-slis-source.png)
{: .shadow width="900" }

```python
flag = 'brunner{' + input() + '}'
n = int.from_bytes(flag.encode())
lis = [n//(i+2) - n//(i+3) for i in range(9**5)]
assert sum(lis) == 22263691028918788395010325066307464924652601045336492930678310479674861811846
```

**What the code does:**
- The flag is `brunner{` + our input + `}`.
- `flag.encode()` converts the string to bytes.
- `int.from_bytes()` turns those bytes into one huge integer `n`.
- `lis` goes over `i` from `0` to `9**5 - 1` (that's `59048`).
- Each item is `n//(i+2) - n//(i+3)`.
- The `assert` checks that all the items add up to a specific constant.

**The trick:**
The sum telescopes, meaning almost every term cancels out the one next to it:
\[
\sum_{i=0}^{N-1} \left( \left\lfloor \frac{n}{i+2} \right\rfloor - \left\lfloor \frac{n}{i+3} \right\rfloor \right) = \left\lfloor \frac{n}{2} \right\rfloor - \left\lfloor \frac{n}{N+2} \right\rfloor
\]
where \(N = 9^5 = 59049\). So the constant is basically \(\lfloor n/2 \rfloor\) minus a tiny term. Since \(n\) is huge, that means:
\[
n \approx 2 \times \text{constant}
\]
Using the exact constant, you can solve for `n` exactly (or start from the approximation and adjust). Then convert `n` back to bytes and decode it to get the flag.

**Flag:** `brunner{Pease_porridge_sHOrT_:)}`

---

## Company Discount (100 pts, Easy, Malware)

**Author:** OddNorseman  
**Description:** I got this email about a new company discount! Seems like an amazing perk - check it out yourself!

**Note:** This challenge might trigger your antivirus. Although "defanged" and completely safe to run, please always treat malware/unknown challenges like this as real and use a sandbox such as a VM or Windows Sandbox.

![Challenge card for "Company Discount"](/assets/img/posts/brunnerctf/12-companydiscount-card.png)
{: .shadow width="900" }

The attachment was `Brunnerne_Employee_Discount_Newsletter_2026.hta`, an HTA (HTML Application) file. Opening it in a text editor instead of running it showed a fake "Brunnerne Inc. Employee Newsletter" page:

![The malicious .hta file's source — an HTA:APPLICATION wrapper around a fake newsletter page](/assets/img/posts/brunnerctf/13-companydiscount-hta-source.png)
{: .shadow width="900" }

The page's script hid a heavily obfuscated PowerShell one-liner (mixed-case commands, glued-together strings, `IEX`). It downloads a second stage from a Cloudflare Worker URL, so I fetched that URL myself with `curl` instead of running anything:

```bash
curl -s https://summer-darkness-50d9.oluf-sand.workers.dev/analytics/1ca729e6-5081-48da-a9b5-c1b8c21b433b
```

![Fetching the obfuscated stage-2 PowerShell payload with curl](/assets/img/posts/brunnerctf/14-companydiscount-stage2-curl.png)
{: .shadow width="900" }

The stage-2 script fetches a third URL, and that one turned out to be the flag in plain text:

```bash
curl https://summer-darkness-50d9.oluf-sand.workers.dev/analytics/17d995a0-46e2-4c06-95d0-6165771cd1b7
```

![Fetching the stage-3 payload — it's the flag in plaintext](/assets/img/posts/brunnerctf/15-companydiscount-stage3-flag.png)
{: .shadow width="900" }

![Confirming the same flag by visiting the URL directly in the browser](/assets/img/posts/brunnerctf/16-companydiscount-flag-browser.png)
{: .shadow width="900" }

**Flag:** `brunner{wh00ps_l3ts_1gn0r3_th1s_4nd_h0p3_1T_d03snt_n0t1c3}`

### Takeaway
- Open HTA, JS, and Office files in a text editor or sandbox before ever running them.
- Obfuscated PowerShell is a common malware trick. Look for `IEX`, glued-together strings, and suspicious URLs.
- Following the chain of download URLs (the stages) often leads straight to the payload, or here, the flag.

---

## Lessons Learned
- **Crypto:** understand how the encryption works before writing a decryptor. Telescoping sums show up a lot in CTF crypto.
- **Malware:** never run unknown attachments. Read scripts in a text editor, and fetch their URLs with `curl` instead.
- **Documentation:** save screenshots and exact commands as you go. I learned this one the hard way in this CTF.

---

## References
- [BrunnerCTF](https://brunnerctf.com) (archived)
- [HTA File Format](https://en.wikipedia.org/wiki/HTML_Application)
- [PowerShell Obfuscation Techniques](https://www.blackhillsinfosec.com/powershell-obfuscation/)


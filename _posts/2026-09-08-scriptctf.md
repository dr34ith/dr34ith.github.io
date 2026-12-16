---
layout: post
title: "scriptCTF Writeup"
date: 2026-09-08 09:00:00 +0800
last_modified_at: 2026-09-17 09:00:00 +0800
categories: [CTF, Crypto]
tags: [scriptCTF, Crypto, Forensics]
platform: scriptCTF
difficulty: Medium
author: dreaith
---

scriptCTF had a good mix of crypto and forensics challenges built around one idea: things aren't always what they seem. The ones that took me longest were the ones where I trusted the first tool's result instead of double-checking it. Everything below is grouped by category.

## Crypto

### 1. Misdirection (252 pts)

**Description:** *It is not what it is.*
**Attachments:** `enc.txt`

The ciphertext looked like plain binary at first:

```
100010001010000010000111101...
```

![CyberChef Bacon Cipher Decode recipe applied to the ciphertext](/assets/img/posts/scriptctf/01-misdirection-bacon.png)
{: .shadow width="900" }

It wasn't binary. CyberChef's **Bacon Cipher Decode** (Standard I=J/U=V, translation `0/1`) solved it right away:

```
SCRIPTCTFNOTWHATITSEEMS
```

Put into the flag format: `scriptCTF{NOTWHATITSEEMS}`

### 2. Mis direction Again

**Description:** *Simpler, yet harder.*

This one really is a long binary string:

```
1111010010001111011100001011100001100001111000000100110111110
0011000101000010001110100110100010100010101100100110101011011
0011000110111011011101011100001111010001010110111000110111000
...
```

The trick: don't split it into 8-bit ASCII characters. Convert the binary straight to a number instead, and the digits of that number are ASCII codes written out in decimal. For example, `11599114` splits into `[115, 99, 114]`, which spells `"scr"`...

![dCode's Binary → Numbers converter](/assets/img/posts/scriptctf/02a-ascii-decode-part1.png)
{: .shadow width="900" }

Running those numbers through dCode's ASCII Code converter gives the flag:

![dCode's ASCII Code converter, with the flag highlighted](/assets/img/posts/scriptctf/02b-ascii-decode-flag.png)
{: .shadow width="900" }

**Flag:** `scriptCTF{m1sd1r3ct10n_f1n4l_b055}`

### 3. Oops

**Attachments:** `chall.py`, `enc.txt`

The challenge script shows exactly why it's called "Oops":

![chall.py source, seeding the RNG with the current Unix timestamp before generating the AES key](/assets/img/posts/scriptctf/11-oops-source.png)
{: .shadow width="900" }

```python
import random
import time
from Crypto.Cipher import AES
from Crypto.Util.Padding import pad, unpad
from hashlib import sha256

flag = open('flag.txt', 'rb').read()

random.seed(int(time.time()))       # seeded with the current Unix timestamp (seconds precision)
key = random.randbytes(32)          # 32-byte AES key, deterministic if the seed is known

cipher = AES.new(key, AES.MODE_ECB) # ECB mode, no IV
enc = cipher.encrypt(pad(flag, 16)).hex()
open('enc.txt', 'w').write(enc)
```

The bug is the seed. `random.seed(int(time.time()))` means the whole 256-bit AES key comes from just the time (in seconds) when the script ran. The file's creation time narrows that down to a few possible seconds, so I tried each one: recreate the key the same way, decrypt, and check whether the result contains `scriptCTF`:

```python
import random
from Crypto.Cipher import AES
from Crypto.Util.Padding import unpad

enc = bytes.fromhex(open('enc.txt').read().strip())

for ts in range(KNOWN_START, KNOWN_END):
    random.seed(ts)
    key = random.randbytes(32)
    cipher = AES.new(key, AES.MODE_ECB)
    try:
        pt = unpad(cipher.decrypt(enc), 16)
        if b'scriptCTF' in pt:
            print(ts, pt)
    except ValueError:
        continue
```

The right timestamp decrypted straight to the flag:

![The brute-forced decryption output, with the recovered flag highlighted among the padding bytes](/assets/img/posts/scriptctf/12-oops-decrypted-flag.png)
{: .shadow width="900" }

**Flag:** `scriptCTF{mY_buck37_1s_l34klng!}`

## Forensics

### 1. BruteForced (358 pts)

**Description:** *Help! Our website got bruteforced. Hopefully the attacker did not leak anything.*
**Attachments:** `log.pcap`

![Challenge card for "BruteForced"](/assets/img/posts/scriptctf/13-bruteforced-card.png)
{: .shadow width="900" }

The pcap is full of brute-force requests (`GET /flag_4910`, `/flag_4911`, ...), all returning 404. Filtering for `http.response.code == 200` found exactly one hit, `/flag_4919`, but its response was empty.

![Wireshark filtered to http.response.code == 200, showing the single 200 OK hit for /flag_4919 with an empty body](/assets/img/posts/scriptctf/14-bruteforced-http200-filter.png)
{: .shadow width="900" }

Following the TCP stream showed the full URL: `http://ctf.scriptsorcerers.xyz/flag_4919`.

![Following the TCP stream, showing the full request/response and the "Full request URI"](/assets/img/posts/scriptctf/15-bruteforced-tcpstream.png)
{: .shadow width="900" }

Opening it over plain HTTP showed nothing, but over **HTTPS** it worked:

![The flag rendering after loading the URL over HTTPS instead of HTTP](/assets/img/posts/scriptctf/03-bruteforced-flag.png)
{: .shadow width="900" }

**Flag:** `scriptCTF{7h3_h1dd3n_3ndp01n7_g0t_l34k3d}`

### 2. John Cena (480 pts)

**Description:** *You can't see me!*
**Attachments:** `enc.png`

![The challenge image, enc.png, a photo of John Cena](/assets/img/posts/scriptctf/17-johncena-challenge-image.png)
{: .shadow width="900" }

I started with the usual steganography tools. `exiftool` only showed normal PNG metadata:

![exiftool on enc.png, nothing but standard PNG and ICC profile metadata](/assets/img/posts/scriptctf/16-johncena-exiftool.png)
{: .shadow width="900" }

`zsteg` found what looked like an OpenPGP key pair hidden in the image's pixels:

![zsteg output finding what looks like OpenPGP key data](/assets/img/posts/scriptctf/04-john-cena-zsteg.png)
{: .shadow width="900" }

`file` agreed they look like OpenPGP keys, but they turned out to be a dead end:

![file confirming the extracted secret.key and public.key look like OpenPGP key data, but this was a dead end](/assets/img/posts/scriptctf/18-johncena-openpgp-deadend.png)
{: .shadow width="900" }

`binwalk` found two compressed chunks, and I extracted them with `binwalk -e`, but neither was useful:

![binwalk and binwalk -e run against enc.png, finding two zlib-compressed chunks](/assets/img/posts/scriptctf/19-johncena-binwalk.png)
{: .shadow width="900" }

![Listing the two extracted zlib chunks from the binwalk output](/assets/img/posts/scriptctf/20-johncena-binwalk-extracted.png)
{: .shadow width="900" }

With exiftool, zsteg, and binwalk all empty, I stopped digging through the file's bytes and looked at what I'd actually been given: a stock-looking photo of John Cena, with a "you can't see me" joke as the description. Maybe the photo itself was the clue. A reverse image search found the original on Wikipedia:

![Reverse image search identifying the photo and pointing to its Wikipedia source](/assets/img/posts/scriptctf/21-johncena-google-identify.png)
{: .shadow width="900" }

I downloaded the original, converted it to PNG (with `convert`, not just renaming it), and compared the two files' headers with `xxd`:

![xxd head -20 comparison between the Wikipedia original (JohnWiki.png) and the challenge image (enc.png)](/assets/img/posts/scriptctf/22-johncena-xxd-compare.png)
{: .shadow width="900" }

```python
from PIL import Image
orig = Image.open("JohnWiki.png").convert("RGB")
chall = Image.open("enc.png").convert("RGB")
print("Orig. picture in wiki Size: ", orig.size)
print("Challenge/enc size: ", chall.size)
```

![Comparing image dimensions between the Wikipedia original and the challenge image](/assets/img/posts/scriptctf/05-john-cena-compare.png)
{: .shadow width="900" }

```
Orig. picture in wiki Size:  (3661, 4866)
Challenge/enc size:  (500, 665)
```

After shrinking the original to the same size, I compared the **first row** of pixels. Each pixel that differs between the two images is a `1`, and each one that matches is a `0`. Grouped into 8-bit chunks, those bits spell the flag:

```python
dec = ''
width, height = img.size
for i in range(1):
    for j in range(width):
        if pixels[i, j] != enc_pixels[i, j]:
            dec += '1'
        else:
            dec += '0'

chunks = [dec[i:i+8] for i in range(0, len(dec), 8)]
flag = ''.join(chr(int(c, 2)) for c in chunks)
print(flag)
```

![Terminal output with the decoded flag string](/assets/img/posts/scriptctf/06-john-cena-solved.png)
{: .shadow width="900" }

(I later re-ran the header comparison on a renamed copy of the challenge file, just to make sure I hadn't mixed up which PNG was which. Same result.)

![A repeat xxd header comparison confirming the same file identity](/assets/img/posts/scriptctf/23-johncena-xxd-compare2.png)
{: .shadow width="900" }

**Flag:** `scriptCTF{y0u_c4nt_s33_m3_unl355_y0u_s33_m3???}`

### 3. Recover My Pet

**Attachments:** `images.zip` (36 scrambled 60x60 PNG tiles)

Each tile's filename has two numbers (like `1_1.png` or `11_17.png`):

![Listing and identifying the 36 extracted tiles, all 60x60 PNGs](/assets/img/posts/scriptctf/24-recovermypet-filelisting.png)
{: .shadow width="900" }

Every tile has a description in its metadata, like this:

> *i once had a cat, u know. but this crazy scientist took my cat and turned it into a donut 76 times and i cant find my cat anymore! (2/2)*

![exiftool description on one of the tiles, giving its scramble iteration count and sequence position](/assets/img/posts/scriptctf/25-recovermypet-exiftool-desc.png)
{: .shadow width="900" }

The wording, the count ("76 times"), and the `(n/n)` marker change from tile to tile, because each tile has its own settings. "Turned my cat into a donut" points to **Arnold's Cat Map**, a well-known way of scrambling an image's pixels. The two numbers in each filename are its `a` and `b` values, and the count in the description is how many times it was applied:

![Googling "Arnold Cat Map"](/assets/img/posts/scriptctf/07-arnold-cat-map.png)
{: .shadow width="900" }

![Wikipedia's Arnold's cat map article and its transformation matrix](/assets/img/posts/scriptctf/08-inverse-matrix.png)
{: .shadow width="900" }

$$x' = (x + a \cdot y) \bmod N \qquad y' = (b \cdot x + (ab+1) \cdot y) \bmod N$$

To undo it, apply the **inverse matrix** as many times as each tile's description says:

$$\text{inverse} = \begin{bmatrix} ab+1 & -a \\ -b & 1 \end{bmatrix}$$

I wrote `ImageSolver.py` to read each tile's `a`, `b`, and count from its metadata, unscramble it, and then put all 36 tiles back together in a grid:

![ImageSolver.py's output, listing the a/b/iter/grid values it read from each of the 36 tiles before reassembling them](/assets/img/posts/scriptctf/27-recovermypet-solver-output.png)
{: .shadow width="900" }

My first try put the tiles in the wrong order and made a mess (you can just about see bits of red handwriting and gray cat fur):

![The first, incorrectly-ordered reassembly attempt, a garbled mix of tiles](/assets/img/posts/scriptctf/28-recovermypet-garbled-firstpass.png)
{: .shadow width="900" }

After fixing the tile order, the image showed a sleeping cat in a blanket, with the flag hand-drawn in red cursive around it:

![The correctly reassembled image, a sleeping cat under a blanket with the flag drawn in red cursive text around it](/assets/img/posts/scriptctf/29-recovermypet-final-image.png)
{: .shadow width="900" }

The flag is hand-drawn in curly cursive, and the last few characters run behind a drawn coffee cup, so I'm not 100% sure of the exact spelling. My best reading is `scriptCTF{w@t_4_cw1e_p@to...}`; after "p@to" the cup covers it in my copy. I'd rather say that than present a guess as the real flag.

### 4. Ron

**Description:** *The password is his name.*

The image is the Harry Potter logo, and the challenge title "Ron" is the only hint, so the steghide password is probably some form of **Ron Weasley**'s name.

![The Harry Potter logo used as the challenge image](/assets/img/posts/scriptctf/09-ron-harrypotter.png)
{: .shadow width="900" }

Instead of guessing blindly, I looked up the character's full name:

![Wikipedia's Ron Weasley article, confirming his full name and portrayal by Rupert Grint](/assets/img/posts/scriptctf/30-ron-wikipedia.png)
{: .shadow width="900" }

![A search confirming "Ronald Bilius Weasley" as the character's full name](/assets/img/posts/scriptctf/31-ron-google-fullname.png)
{: .shadow width="900" }

and made a small wordlist of name variations:

```
ronaldronweasley
ronald
ronaldweasley
ronweasley
ronaldbilliusweasley
ronaldbweasley
```

```bash
$ steghide extract -sf harrypotter.jpg
Enter passphrase: ronaldbweasley
wrote extracted data to "flag.txt".

$ cat flag.txt
scriptCTF{h1s_m1ddl3_n4m3_is_b1llus???}
```

![cat flag.txt, showing the extracted flag](/assets/img/posts/scriptctf/32-ron-catflag.png)
{: .shadow width="900" }

`ronaldbweasley` (first name + middle initial + last name) was the password. An even faster way is **stegseek**, which tries the whole wordlist automatically:

![stegseek finding the passphrase in a single command](/assets/img/posts/scriptctf/10-ron-stegseek.png)
{: .shadow width="900" }

**Flag:** `scriptCTF{h1s_m1ddl3_n4m3_is_b1llus???}`

## Final flags

| Challenge | Flag |
|---|---|
| Misdirection | `scriptCTF{NOTWHATITSEEMS}` |
| Mis direction Again | `scriptCTF{m1sd1r3ct10n_f1n4l_b055}` |
| Oops | `scriptCTF{mY_buck37_1s_l34klng!}` |
| BruteForced | `scriptCTF{7h3_h1dd3n_3ndp01n7_g0t_l34k3d}` |
| John Cena | `scriptCTF{y0u_c4nt_s33_m3_unl355_y0u_s33_m3}` |
| Recover My Pet | `scriptCTF{w@t_4_cw1e_p@to...}`|
| Ron | `scriptCTF{h1s_m1ddl3_n4m3_is_b1llus}` |

## Takeaways

- Two challenges punished the "obvious" reading of the data. One looked like binary but was a Bacon cipher; the other looked like normal binary-to-text but was really decimal ASCII codes. Check what a string of digits actually represents before assuming.
- If a script seeds its random numbers with something guessable like `time.time()`, the key is only as strong as the number of seconds you'd have to try. Check where the randomness comes from before trusting the encryption.
- A 200 OK with an empty body in a pcap isn't always a dead end. The real page might only be served over HTTPS.
- When a challenge image is an edited version of a public photo, comparing it with the original is often faster than running every stego tool. But still make sure the `zsteg`/`binwalk` leads really are dead ends.
- Metadata isn't always noise. Sometimes it's the challenge author giving you the exact settings you need, one set per file.

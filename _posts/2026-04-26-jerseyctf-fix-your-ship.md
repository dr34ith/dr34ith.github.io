---
layout: post
title: "JerseyCTF VI: Fix Your Ship, Repairing Corrupted File Headers"
date: 2026-04-26 10:00:00 +0800
categories: [CTF, Forensics]
tags: [JerseyCTF, Forensics, File Signatures, Magic Bytes]
platform: JerseyCTF
difficulty: Easy
author: dreaith
---

## Challenge Info
- **Challenge:** Fix Your Ship (405 pts, Easy)
- **Category:** Forensics
- **Platform:** JerseyCTF VI
- **Description:**  
  > Your ship has crash-landed and you need to fix the engine, but the files to access the schematics have been corrupted and their hexadecimal bits have been changed. Luckily, you remember the first file is a PNG, which should give clues on how to fix the other files.

---

## Scenario
We get three files (`file1`, `file2`, `file3`) that look like raw data. The description says the first one is a PNG, and each file holds a piece of the flag. What's broken is their file signatures (magic bytes), the first few bytes that tell programs what kind of file it is.

---

## Tools Used
- `file`, to identify file types
- `xxd`, for hex dumps
- `python3`, for byte patching
- HeXed (hex editor), for manual byte editing
- Standard image and video viewers

---

## Step 1: Initial Analysis

First, I checked what the files are detected as:

```bash
file file*
```

Output:
```
file1: data
file2: data
file3: data
```

None of them are recognized. Next, I dumped the first 16 bytes of each to look at their headers:

```bash
for i in 1 2 3; do echo "=== file$i ==="; xxd -l 16 file$i; done
```

Output:
```
=== file1 ===
00000000: 8900 0000 0d0a 1a0a 0000 000d 4948 4452  ............IHDR

=== file2 ===
00000000: 0000 00e0 0010 4a46 4946 0001 0101 0064  ......JFIF.....d

=== file3 ===
00000000: 0000 0020 7066 7974 6973 6f6d 0000 0200  ... pfytisom....
```

**Analysis:**
- **file1** should be a PNG. The standard PNG signature is `89 50 4E 47 0D 0A 1A 0A`. Here, bytes 1 to 3 (`50 4E 47`, which spell "PNG") have been zeroed out. The rest (`0D 0A 1A 0A`) and the `IHDR` chunk are fine.
- **file2** should be a JPEG. A JPEG starts with `FF D8` and ends with `FF D9`. This one starts with `00 00 00 E0`, but `JFIF` at offset 6 gives it away as a JPEG with a broken start.
- **file3** should be an MP4. The `ftyp` marker is scrambled: instead of `66 74 79 70` (`ftyp`), it reads `70 66 79 74` (`pfyt`). Everything after it looks intact.

---

## Step 2: Repairing the PNG (file1)

A PNG file must start with the 8-byte signature:
```
89 50 4E 47 0D 0A 1A 0A
```
In `file1`, bytes 1 to 3 are `00 00 00` instead of `50 4E 47`. A one-line Python command patches them:

```bash
python3 -c "with open('file1','r+b') as f: f.seek(1); f.write(b'\x50\x4E\x47')"
```

**Explanation:**
- `seek(1)` moves the file pointer to the second byte (offset 1).
- Then it writes the three missing bytes: `0x50` (`P`), `0x4E` (`N`), `0x47` (`G`).

Now `file1` is a valid PNG. Opening it shows a starship schematic and a clue:

![Repaired file1 PNG, HUK-720 "Hawk" schematic with first flag fragment and a clue about file2](/assets/img/posts/jerseyctf/03-fixyourship-file1-png.png)

> **Clue:** Second file's first hex digit is FF and the last digit is D9.

That's exactly how a JPEG starts and ends.

---

## Step 3: Repairing the JPEG (file2)

Going by the clue and the JPEG format:
- **Header (Start of Image):** `FF D8`
- **Trailer (End of Image):** `FF D9`

Both ends were broken. In a hex editor (HeXed), I changed:
- The first two bytes to `FF D8`.
- The last two bytes to `FF D9`.

After saving, `file2` opens as a normal JPEG, showing the second piece of the schematic, labeled `_voyager_`.

![Repaired file2 JPEG, engine bay schematic labeled "_voyager_"](/assets/img/posts/jerseyctf/04-fixyourship-file2-jpeg.png)

**Note:** the clue mentions both the first and last bytes, which is the hint that the end of the file needed fixing too, not just the start.

---

## Step 4: Repairing the MP4 (file3)

MP4 files have an `ftyp` marker near the start, at bytes 4 to 7. In `file3`, those bytes are `70 66 79 74` (`pfyt`) instead of `66 74 79 70` (`ftyp`). Another short Python script fixes it:

```python
with open('file3', 'rb') as f:
    data = bytearray(f.read())

data[4:8] = b'\x66\x74\x79\x70'  # "ftyp"

with open('file3_fixed.mp4', 'wb') as f:
    f.write(data)
```

**Explanation:**
- `data[4:8]` selects the four bytes of the `ftyp` marker.
- They get replaced with the correct ASCII values: `f` = `0x66`, `t` = `0x74`, `y` = `0x79`, `p` = `0x70`.

Checking the fix:
```bash
file file3_fixed
# file3_fixed: ISO Media, MP4 Base Media v1 [ISO 14496-12:2003]
```

Playing the repaired MP4 shows the last piece of the flag on screen: `apollo}`.

---

## Step 5: Combining the Flag

That's all three pieces:
- **file1:** `jctf{starship`
- **file2:** `_hawk_`
- **file3:** `apollo}`

Put together, the flag is:

```
jctf{starship_hawk_apollo}
```

---

## Lessons Learned
- **File signatures (magic bytes)** are the first thing to check when a file won't open. Compare them against a list of known signatures.
- **A hex editor** is the easiest way to fix a few bytes by hand.
- **Challenge clues** often point to exact byte values (like "first hex digit is FF and last is D9").
- **Python** is handy for quick byte patches once you know the offset.
- Always check the result with `file` or by actually opening the file.

---

## References
- [Gary Kessler's File Signatures Table](https://www.garykessler.net/library/file_sigs_GCK_latest.html)
- [PNG Specification](https://www.w3.org/TR/PNG/)
- [JPEG File Interchange Format](https://en.wikipedia.org/wiki/JPEG_File_Interchange_Format)
- [ISO Base Media File Format (MP4)](https://en.wikipedia.org/wiki/ISO_base_media_file_format)


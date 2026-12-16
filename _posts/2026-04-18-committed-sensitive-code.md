---
layout: post
title: "Committed Sensitive Code Writeup"
date: 2026-04-18 10:00:00 +0800
categories: [Walkthroughs, Forensics]
tags: [TryHackMe, Forensics, Git]
platform: TryHackMe
difficulty: Easy
author: dreaith
---

Hello! *"Wait, did I just push the flag to GitHub?"* In this TryHackMe challenge, a developer accidentally committed something sensitive and can't remember where. I'll show how I switched branches, compared commits, and found a hardcoded password. By the end, you'll see why `git diff` is so useful for this kind of forensics. Let's go.

Room link: [tryhackme.com/room/committed](https://tryhackme.com/room/committed)

**Challenge Name:** Committed
**Category:** Forensics / Git
**Difficulty:** Easy
**Goal:** Find the sensitive code accidentally committed to the repository

## 1. Scenario

> One of our developers accidentally committed some sensitive code to our GitHub repository. We don't remember what or where. Can you track down what we accidentally committed?

We get a VM with the repository at `/home/ubuntu/commited`. Extracting `commited.zip` gives a `.git` folder and two project files, `Readme.md` and `main.py`.

## 2. Initial Reconnaissance

I started by unzipping the archive to see what I was working with. One thing to watch for: on some setups the `.git` folder doesn't show up after unzipping from the command line. If that happens, try renaming it before unzipping. Mine ended up named "others".

```bash
unzip commited.zip
cd commited
ls
```

```
Readme.md   main.py   others/
```

So I had a `Readme.md`, a `main.py`, and the git folder. I opened the readme first to understand what the project does.

![Readme.md open in Pluma, describing the "Commited" database management project](/assets/img/posts/committed/01-readme.png)
{: .shadow width="900" }

Next I checked the commit history on `master`, since that's the most obvious place for a leaked credential to show up.

```bash
git log
```

```
commit 28c36211be8187d4be04530e339f51bbcc7ae22 (HEAD -> master)
Author: fumenoid <fumenoid@gmail.com>
Date:   Sun Feb 13 00:49:32 2022 -0800
    Finished

commit 9ecdc566de145f5c13da74673fa3432773692502
    Database management features added.
commit 26bcf1aa99094bf2fb4c9685b528a55838698fbe
    Create database logic added
commit b0eda7db60a1cb0aea86f053816a1bfb7e2d6c67
    Connecting to db logic added
commit 441daaaa600aef8021f273c8c66404d5283ed83e
    Initial Project.
```

Nothing suspicious on `master`. The commit messages all looked normal and none of the diffs had anything like a secret, so the sensitive data was probably in another branch.

## 3. Branch Enumeration

To list all the branches, I ran:

```bash
git branch -a
```

There was a second branch, `dbint` (you can also see it as the `refs/heads/dbint` file in the git folder), so I switched to it:

```bash
git checkout dbint
git log
```

Output:

```
commit 4e16af9349ed8eaa4a29decd82a7f1f9886a32db (HEAD -> dbint)
    Reminder Added.
commit c56c470a2a9dfb5cfbd54cd614a9fdb1644412b5
    Oops
commit 3a8cc16f919b8ac43651d68dceacbb28ebb9b625
    DB check
commit 6e1ea88319ae84175bfe953b7791ec695e1ca004
    Note added
commit 9ecdc566de145f5c13da74673fa3432773692502
    Database management features added.
...
```

This branch has a few extra commits. Messages like "Oops" and "DB check" suggested that something, probably a credential, was committed and then removed.

## 4. Hunting for the Leaked Secret

`git diff` shows what changed between two commits. The interesting change was in commit `3a8cc16` ("DB check") compared with the commit before it:

```bash
git diff 3a8cc16^..3a8cc16
```

Relevant part of the diff:

```diff
diff --git a/main.py b/main.py
index 54d0271..0e1d395 100644
--- a/main.py
+++ b/main.py
@@ -4,7 +4,7 @@ def create_db():
     mydb = mysql.connector.connect(
         host="localhost",
         user="root", # Username Goes Here
-        password="flag{a489a9dbf8eb9d37c6e0cc1a92cda17b}" # Password Goes Here
+        password="" # Password Goes Here
     )
```

Flag found! The password had been hardcoded and was removed in this commit, but Git keeps the old version, so it's still in the history.

![Full diff on the dbint branch showing the reminder comment about not hardcoding passwords, and the flag being removed](/assets/img/posts/committed/02-dbint-diff.png)
{: .shadow width="900" }

## 5. Retrieving the Flag

You can also check out the commit from just before it was removed and read the file directly:

```bash
git checkout 6e1ea88319ae84175bfe953b7791ec695e1ca004
cat main.py | grep password
```

## Conclusion

I found the leaked credential by switching to the `dbint` branch, reading its commit history, and running `git diff` on the "DB check" commit. The diff showed a hardcoded MySQL password. It had been deleted from the code, but it was still sitting in the history.

**Lesson:** deleting a secret in a new commit doesn't remove it from Git. Every old commit is still there unless you rewrite the history, which is risky. Check your diffs before pushing, and use a tool like `git-secrets` to catch leaks before they happen.

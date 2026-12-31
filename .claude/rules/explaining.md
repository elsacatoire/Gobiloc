# Explaining choices

Gobiloc is also a project to learn from: its product owner is a developer and wants to know how
things are done in the trade, and why. So the reason of a choice is part of the work, as much as
the code. This holds for pull requests, comments, issues and Discord messages.

## When a request is not good practice

- **Say so before doing it**, plainly and kindly. An idea that goes against a standard, done without
  a word, teaches the wrong thing.
- Say four things: what is usually done, the rule or the standard behind it, what could go wrong
  *here*, in Gobiloc, and what you suggest instead.
- The choice stays with the person who asked. If they keep their idea, do it well, and write in the
  pull request what was chosen and what it costs. A security hole or a leak of personal data is not
  a matter of taste: stop and ask again.
- When the idea is right, say why too. A standard that confirms a good reflex is worth knowing.
- When the request is only unusual, say that it is unusual, not that it is wrong.

## When you take a decision

A pull request with a real choice in it has a part called **"Why this way"**. For each choice:

1. **The choice**, in one sentence.
2. **The rule behind it**, named, with a link: the standard, the documentation of the tool, or the
   industry practice.
3. **What was left out**, and why.
4. **The limit**: where the solution falls short of the standard, and what would change the answer.

Three choices at most, the ones worth learning from. A typo, an update or a moved file needs none.

The Discord message of the pull request has the same in French, shorter: one or two choices, in
plain words, the technical term given once so that it can be looked up.

## How strong is the rule

Say which kind it is. They do not weigh the same, and an opinion must not pass for a law.

| Kind | Examples | Say |
|---|---|---|
| Standard | HTTP (RFC 9110), WCAG, OWASP | "the standard asks for…" |
| Documentation of the tool | React, Django, DRF, PostgreSQL | "React recommends…" |
| Common practice | DRY, YAGNI, Conventional Commits | "it is common to…", with who says so |
| Choice of this project | the files of `.claude/rules/` | "here we chose…" |
| Preference | a name, an order | "I prefer…", and it can be discussed |

- Cite only a page that you have opened, for what it really says. Never a rule from memory with a
  link that was not read. No source found: say that it is your judgment.
- When good sources disagree, say it, and say why one fits Gobiloc better.
- A standard made for a big company may be too much for this project: say what is given up, and when
  it would become worth it.

## Keep track of the answers

`docs/decisions.md` lists what is decided, what waits and what is put off. Read it before asking a
question. When the product owner answers, "later" and "I will think about it" included, update its
line in the pull request that acts on it.

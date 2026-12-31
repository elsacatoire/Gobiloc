# Study: an app for the landlords

Asked for by the product owner in [#306](https://github.com/elsacatoire/Gobiloc/issues/306): "the twin
of the app, the app for the landlord, to deal flat share locations". I read it as: the owner of a flat
rented to flatmates follows the tenants, the rents and the papers.

**Short answer.** It can be built, but it is a second product: other users, sensitive papers, rules set
by law, and good tools already there. I advise to wait until flats use Gobiloc, and to test the idea
with a few landlords first. If it is a yes, build **a second space in the same app**, not a twin with its
own server.

Read at `main@33bc4c7`. Web pages read on 2026-12-31. The law is read by a developer: it is not legal
advice.

## What a landlord needs

| Need | Size | What makes it hard |
|---|---|---|
| Flats and rooms: address, surface, rent, charges | M | |
| Leases: who, from when, until when, deposit | M | Two kinds, see below |
| Rents: due, received, late | M | Every month, even when nobody opens the app: needs a [clock](../roadmap.md#the-shared-parts) |
| Rent receipts | S to M | Set by law, see below |
| Papers shared with the tenants | S | The documents page does most of it, with links |
| Reminders: insurance, end of a lease | S | Needs a clock and e-mails |
| A tenant reports a problem | M | A conversation: status, pictures |

Together it is an **L**: four or five times the documents page. Sizes are explained in the [roadmap](../roadmap.md#how-to-read-the-table).

## What is different from today

**1. The wall between the landlord and the flat.** Today the app has
[one rule](../architecture.md#per-flat-isolation): a member of the flat sees everything, anybody else
sees nothing. A landlord is neither. They must never see the lists, the budget, who is away, the diets
or the pronouns. So it takes a second kind of access, with its own tests, on the most sensitive part of
the app.

**2. The leases.** The law knows [two cases](https://www.service-public.gouv.fr/particuliers/vosdroits/F34661):
one lease signed by everybody, or one lease per person. With a single lease and a "clause de
solidarité", someone who leaves still answers for the rent for up to 6 months after their notice, unless
somebody replaces them sooner. The model must know that.

**3. The receipts.** They are owed
[when the tenant asks, free of charge](https://www.inc-conso.fr/content/logement/vous-demandez-une-quittance-de-loyer-votre-proprietaire),
with the rent and the charges apart. Sending them by e-mail needs the tenant's express agreement. An app
that writes them must get them right.

**4. The papers of the tenants.** The CNIL has a
[reference text on renting](https://www.cnil.fr/sites/cnil/files/atoms/files/referentiel_relatif_aux_traitements_de_donnees_personnelles_mis_en_oeuvre_dans_le_cadre_de_la_gestion_locative.pdf),
which also speaks to online platforms. It is not binding, but it shows what is expected: the file of
someone who applied is kept about 3 months, the data of a tenant until the accounts are closed, then
about 3 years in an archive. Gobiloc would hold identity papers and payslips. **I advise never to take
the files of candidates.**

**5. The money.** Collecting the rent for the landlord is a
[payment service](https://acpr.banque-france.fr/system/files/2025-10/20251017_Forum-Fintech-ACPR-AMF-2025_Atelier_Paiement.pdf),
says the French regulator: whoever receives money for someone else needs a regulated status, or a
partner who has one. Gobiloc would only write down "received", as it does for the repayments.

## What exists already

[Rentila](https://www.rentila.com/) lists the rents, the receipts sent each month, the leases, the
inventories, electronic signature, a bank link and a free space for the tenant. One can start for free.
Its home page does not speak of flat shares: a lease per room, people who come and go, a deposit in
parts. That is where Gobiloc could be better. One page of one competitor is not a market study.

## The options

| Option | For | Against |
|---|---|---|
| **A. A twin**: another app, another server | Nothing mixed | Accounts, language, theme, tests and hosting twice. The two sides, landlord and flat, would have to talk through the network |
| **B. A second space in the same app**: one account, one server, a "landlord" side | Everything built serves again; the lease links the two sides | The wall of point 1 must be perfect |
| **C. A small step for the flat**: the landlord is a [contact](../roadmap.md#next-used-every-week-free-to-run), the lease and the receipts are documents, the rent is an expense that comes back | Useful to the flatmates now, with no landlord and no new rule | The landlord has no access |

**C now, then B if landlords ask for it.** Building when the need is there, and not in case it comes, is
a common rule ([YAGNI](https://martinfowler.com/bliki/Yagni.html)). C costs nothing more: its three parts
are in the roadmap for their own sake. A person who is both a landlord and a flatmate is one more reason
for B: one account.

If it is B one day, its first version would be: a flat, its leases, the rents written down by hand, the
receipts. No payment, no candidate, no signature.

## Before writing any code

1. Ask five landlords who rent to flatmates what they use, what annoys them, and what they would pay.
2. Have someone who knows the law read the receipt, and the privacy policy.
3. Count what it costs then: e-mails and a clock at least, so a domain name and about 1 $ a month, and
   a server that does not sleep if people pay for it.

## Questions for the product owner

1. **What did you have in mind?** Following the tenants and the rents, as I understood, or also finding
   flatmates (adverts, candidates)? The second is another product again, with the most sensitive papers.
2. **For whom?** One person who rents one flat, or an agency? I advise the first.
3. **Do you know a few landlords** who would answer questions?
4. **Later, starting with option C?** I advise yes.

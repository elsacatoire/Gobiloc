# Lexicon (French ↔ English)

The word Gobiloc uses for each recurring thing and action, in each language. One word per
thing: a rejected synonym is not used in the interface, even where it reads well. The writing
rules are in `.claude/rules/writing.md`. This file is the only place where these choices are
written; add a line when a new recurring word appears, in both languages.

Words are given in sentence case, as in a title or a button.

## Things

| Thing | French | English | Not used | Why |
|---|---|---|---|---|
| The group of people who share a home, and its space in the app | colocation | flat share | fr: coloc (in a sentence), appartement, logement, foyer · en: flat (in a sentence), flatshare, household, house share | "colocation" and "flat share" are what the catalogs use most; "appartement" and "flat" name the place, not the group |
| Its short form, for the menu entry only (`common.nav.home`) | Coloc | Flat | anywhere else | the mobile menu has room for one short word |
| A person of the flat share | colocataire | flatmate | fr: coloc, membre, habitant · en: roommate, housemate, member | "colocataire" is epicene; "roommate" is American and means sharing a room |
| A person who left the flat share | ex-colocataire | former flatmate | fr: ancien colocataire | epicene in French |
| A list of tasks | liste | list | fr: checklist, todo, to-do list · en: checklist, todo | "checklist" and "todo" are words of the code |
| The kind of a list (courses, ménage…) | catégorie | category | fr: type · en: type | the list page already says "Catégorie" |
| The name of a list, of a flat share | nom | name | fr: titre · en: title | one word for what "Renommer" changes |
| A line of a list | tâche | task | fr: todo, élément, item · en: item, todo | |
| The shared money of the flat share | budget | budget | fr: cagnotte, compte, caisse · en: kitty, account | |
| The budget every flat share has, created with it, never deleted | budget principal | main budget | fr: budget commun (as the kind), budget par défaut · en: default budget, primary budget | "Budget commun" is the name it gets, not what it is |
| A budget the flatmates add, with its own currency | budget supplémentaire | additional budget | fr: budget secondaire, sous-budget · en: secondary budget, extra budget, sub-budget | |
| An amount someone paid for the flat share | dépense | expense | fr: frais, achat, paiement · en: cost, payment, spending | |
| What a flatmate gives back to another to settle up | remboursement | repayment | fr: paiement, virement, règlement · en: payment, refund, transfer | not an expense: it changes the balances, never the total |
| Expenses of the flat share, as opposed to personal ones | dépenses partagées | shared expenses | fr: dépenses communes · en: common expenses | |
| What a flatmate is owed or owes | solde | balance | fr: balance, équilibre | "balance" is a calque of the English word in this sense |
| The money a budget is counted in (euro, pound…) | devise | currency | fr: monnaie · en: money | "monnaie" also means small change |
| The amount of an expense | montant | amount | fr: prix, somme · en: price, sum | |
| The name a person chooses in the app | pseudo | username | fr: nom, nom d’utilisateur, identifiant · en: name, nickname, login | "nom" asks for a real name; "nom d’utilisateur" is gendered |
| The address used to log in | e-mail, adresse e-mail | email, email address | fr: email, mail, mél, courriel · en: e-mail, mail | "e-mail" is the usual French spelling; "email" the usual English one |
| The secret used to log in | mot de passe | password | fr: mdp, code · en: passcode | |
| What a person has on Gobiloc | compte | account | fr: profil (for the account), espace · en: profile (for the account) | |
| The page with the pseudo and the avatar | profil | profile | fr: compte (for this page) | |
| The optional items of a profile | genre, pronoms, régime alimentaire | gender, pronouns, diet | fr: sexe, civilité, alimentation · en: sex, title, food preferences | gender and pronouns are the person's own words; the catalogs only suggest some (`profile.details.genderSuggestions`, `pronounsSuggestions`) |
| Keeping an item of the profile from the flatmates | Masquer (à mes colocataires) | Hide (from my flatmates) | fr: cacher, rendre privé · en: conceal, make private | |
| What a person says about being reachable | statut (Ne pas déranger, Absence) | status (Do not disturb, Away) | fr: état, disponibilité · en: state, availability | |
| What a person cannot eat, in the profile | allergie alimentaire | food allergy | fr: allergène (as the name of the item), intolérance · en: allergen (as the name of the item), intolerance | the word people use for themselves; the list is the 14 allergens of EU regulation 1169/2011 |
| A choice a person asks the team to add to the lists of the profile (diet, food allergy, gender, pronouns) | suggestion | suggestion | fr: proposition, demande, idée · en: request, proposal, feedback | also the word for the choices offered under gender and pronouns: a suggestion sent may become one |
| The picture of a person | avatar | avatar | fr: photo, image de profil · en: picture, photo | |
| What one flatmate sends to let another join | invitation | invitation | fr: invite · en: invite (as a noun) | |
| The code of an invitation | code d’invitation | invitation code | fr: code (alone) · en: invite code | |
| The address that opens Gobiloc with an invitation code (`/join#<code>`) | lien d’invitation | invitation link | fr: lien (alone, when the code is meant), URL · en: invite link | the link carries the code; the code alone still works, typed on the home page |
| Someone to invite, in the form that creates a flat share | personne | person | fr: invité, contact · en: guest, contact | not a flatmate yet, and "invité" is gendered |
| A document of the flat share (lease, bill…), as an entry of the documents page | document | document | fr: fichier (for the entry), pièce, papier · en: file (for the entry), paper | the entry is a link with a name; "fichier" / "file" is the thing kept elsewhere |
| The address of a document | lien | link | fr: URL, adresse, hyperlien · en: URL, address | "URL" is a word of the code |
| Where the flatmates keep their files, outside Gobiloc | espace de stockage | storage space | fr: drive, cloud, stockage (alone) · en: drive, cloud | no brand, no jargon |
| A site that is not Gobiloc, where a link leads | site externe | external site | fr: site tiers, autre site · en: third-party site | |
| The house rules, as a category of documents | règles de vie | house rules | fr: règlement intérieur · en: rules (alone) | |
| The first page after login | page d’accueil | home page | fr: accueil (alone, in a sentence), tableau de bord · en: homepage, dashboard | |
| A thing the app can do | fonctionnalité | feature | fr: fonction, option · en: function | |
| The calendar page (not built yet) | agenda | calendar | fr: calendrier, planning · en: agenda, planner | "agenda" in English is the list of points of a meeting |
| The messages page (not built yet) | Bulles (the name of the page), message (one message) | Bubbles, message | | a name chosen for the product; to confirm when the page is built |
| The legal terms | conditions générales d’utilisation | terms of use | fr: conditions générales (alone), conditions d’utilisation, CGU · en: terms and conditions, T&Cs, terms of service | the title of the legal page, in full everywhere |
| The privacy text | politique de confidentialité | privacy policy | fr: politique de vie privée, RGPD · en: privacy notice | |
| The app | Gobiloc, l’application | Gobiloc, the app | fr: le site, la plateforme, l’appli · en: the site, the platform, the application | |
| What a person can adjust in their account (language, writing style, optional profile items) | réglages | settings | fr: paramètres, options, préférences · en: options, preferences | |
| The colours of the app, light or dark | thème (automatique, clair, sombre) | theme (automatic, light, dark) | fr: mode sombre, apparence, système · en: dark mode, appearance, system | "automatique" follows the device |
| The style of French writing | écriture (standard, inclusive) | writing style (standard, inclusive) | | |

## Actions

| Action | French | English | Not used | Why |
|---|---|---|---|---|
| Open a session | Se connecter (button), Connexion (title) | Log in | fr: s’identifier, se loguer, ouvrir une session · en: sign in, login (as a verb) | the catalogs say "Log in" everywhere |
| Close the session | Se déconnecter | Log out | fr: déconnexion (on a button), quitter · en: sign out | |
| Make an account | Créer un compte (title, link), Créer mon compte (button) | Create an account, Create my account | fr: s’inscrire, s’enregistrer, ouvrir un compte · en: sign up, register, open an account | one wording from the landing page to the form; "inscription" / "sign-up" stay as the noun in an error |
| Make a thing (list, flat share) | Créer | Create | fr: nouveau / nouvelle (on a button), générer · en: new, make | |
| Put a thing in a list (task, expense) | Ajouter | Add | fr: créer (for a task, an expense), insérer · en: create, insert | |
| Change a thing | Modifier | Edit | fr: éditer, changer, mettre à jour · en: modify, update, change | "éditer" is a calque |
| Change a password | Modifier | Change | | "change a password" is the set phrase in English |
| Change a name | Renommer | Rename | | |
| Keep a change | Enregistrer | Save | fr: sauvegarder, valider, confirmer, OK · en: submit, confirm, OK | |
| Give up a change | Annuler | Cancel | fr: abandonner, retour · en: discard, abort | |
| Remove a thing for good (list, task, account) | Supprimer | Delete | fr: effacer, retirer, enlever · en: remove, erase | |
| Empty the fields of a form | Effacer | Clear | fr: réinitialiser, vider · en: reset | never for a deletion |
| Enter a flat share | Rejoindre | Join | fr: intégrer, entrer dans · en: enter | |
| Go out of a flat share | Quitter | Leave | fr: partir de, sortir de · en: quit, exit | |
| Ask someone in | Inviter | Invite | | |
| Pass a suggestion on to the team | Envoyer (Envoyer ma suggestion), Envoi… | Send (Send my suggestion), Sending… | fr: soumettre, proposer, valider · en: submit, post | |
| Copy to the clipboard | Copier, Copié ! | Copy, Copied! | | |
| Do it again after an error | Réessaie (tu), Réessayez (vous) | Try again | fr: recommencer, retenter, veuillez réessayer · en: retry | |
| Wait for the app | Chargement… | Loading… | fr: chargement en cours, patientez · en: please wait | |
| Go to the next step (not used yet) | Continuer | Continue | fr: suivant, poursuivre · en: next, proceed | reserved for the day a flow has several steps |
| Pass a step (not used yet) | Passer | Skip | fr: ignorer, sauter · en: ignore, pass | |
| Go one step back (not used yet) | Retour | Back | fr: précédent, revenir · en: previous, return | |
| Close a dialog or a result panel | Fermer | Close | fr: quitter · en: dismiss, exit | |
| Write to the team | Nous contacter, Contact (menu) | Contact us, Contact | | |

## Recurring wordings

| Case | French | English |
|---|---|---|
| Something could not be done | Impossible de <verbe> <chose>. Réessaie. | Could not <verb> <thing>. Please try again. |
| Nothing to show yet | Aucun(e) <chose> pour le moment. | No <things> yet. |
| A field is optional | (facultatif) | (optional) |
| A label and its value | <Nom> : {value} | <Name>: {value} |
| The API is starting (`common.wakeUp`) | Gobiloc se réveille. | Gobiloc is waking up. |
| Average, in a table | Moy. | Avg |

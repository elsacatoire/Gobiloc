"""The currencies a budget can be in.

This is the one list of the supported currencies: ISO 4217 codes, all with two
decimals, like the amounts of the expenses. It holds the currencies of Europe
(the euro, then the others; the Icelandic krona is left out because it has no
decimals) and the US and Canadian dollars. To add one, add its code here, in
`docs/api.md` ("Budgets") and in `client/utils/currency.ts` (a client test
compares the two lists), then make the migration (`manage.py makemigrations`).
"""

CURRENCIES = (
    "EUR",
    "GBP",
    "CHF",
    "SEK",
    "NOK",
    "DKK",
    "PLN",
    "CZK",
    "HUF",
    "RON",
    "USD",
    "CAD",
)

# The currency of a budget created without one, and of the budgets that
# existed before budgets had a currency.
DEFAULT_CURRENCY = "EUR"

CURRENCY_CHOICES = [(code, code) for code in CURRENCIES]

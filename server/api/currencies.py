"""The currencies a budget can be in.

This is the one list of the supported currencies: ISO 4217 codes, all with two
decimals, like the amounts of the expenses. To add one, add its code here, in
`docs/api.md` ("Budgets") and in `client/utils/currency.ts` (a client test
compares the two lists), then make the migration (`manage.py makemigrations`).
"""

CURRENCIES = ("EUR", "USD", "GBP", "CHF", "CAD")

# The currency of a budget created without one, and of the budgets that
# existed before budgets had a currency.
DEFAULT_CURRENCY = "EUR"

CURRENCY_CHOICES = [(code, code) for code in CURRENCIES]

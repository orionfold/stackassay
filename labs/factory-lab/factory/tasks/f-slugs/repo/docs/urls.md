# URL conventions

Public URLs are for people: readable, stable, and never broken.

## Slugs

Anything shown in a URL by name uses a slug, made from its title like this:

1. Transliterate to ASCII: drop accents (`Café` → `Cafe`), and drop any character that has no ASCII form.
2. Lowercase.
3. Every run of characters other than `a`–`z` and `0`–`9` becomes a single hyphen; trim hyphens from both ends.
4. At most 40 characters. If longer, cut at the last hyphen at or before character 40 so no word is split
   (if there is no such hyphen, cut at character 40), then trim hyphens again.
5. If nothing is left, the slug is the kind of thing in lowercase (for articles, `article`).

Slugs are unique within their kind: when a slug is taken, add `-2`, then `-3`, and so on, in creation order.
A slug is set when the thing is created and never changes.

## Old links

When a URL scheme changes, every old URL keeps working with a permanent redirect: status 301, an empty body, and a
`Location` header with the new path. Unknown paths return 404 with body `not found`.

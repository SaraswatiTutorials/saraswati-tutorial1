# Aadhaar Photo for Sign (Odoo 19)

In Odoo Sign, tapping the field named **Aadhaar Photo** opens the camera / gallery
instead of the signature window (there is also a shortcut button on every page),
and the photo is stored at up to 1400 px wide
(Odoo's own window shrinks it to about 343 px on phones). A typed name is not
accepted. All other fields work as before.

The field is found by its name. Keep it `Aadhaar Photo`, type Signature, in
Sign > Configuration > Fields.

## Install
1. Copy this folder to `/odoo/custom/saraswati-tutorial/` on the Odoo server.
2. Odoo: Apps > Update Apps List (needs developer mode).
3. Search for "Aadhaar Photo for Sign" and press Activate.

## Remove
Apps > Aadhaar Photo for Sign > Uninstall. No data is stored by the add-on;
agreements that are already signed keep their photo.

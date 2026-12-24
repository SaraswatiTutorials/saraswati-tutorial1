{
    "name": "Aadhaar Photo for Sign",
    "version": "19.0.1.1.0",
    "category": "Sales/Sign",
    "summary": "Makes the 'Aadhaar Photo' field in Odoo Sign take a real, sharp photo",
    "author": "Saraswati Tutorials",
    "license": "LGPL-3",
    "depends": ["sign"],
    "assets": {
        # The page tutors open from the signing link
        "sign.assets_public_sign": ["aadhaar_sign_photo/static/src/**/*"],
        # Signing from inside Odoo ("Sign Now")
        "web.assets_backend": ["aadhaar_sign_photo/static/src/**/*"],
    },
    "installable": True,
}

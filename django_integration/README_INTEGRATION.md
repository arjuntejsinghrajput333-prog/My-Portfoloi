# Complete Single-Folder Django Portfolio Package (`django_integration/`)

Everything you need to run and import this portfolio into your existing Django project is packaged inside this single `django_integration/` folder:

```text
django_integration/
├── __init__.py
├── apps.py
├── models.py
├── admin.py
├── forms.py
├── views.py
├── urls.py
├── templates/
│   ├── 404.html
│   └── portfolio/
│       ├── index.html
│       └── project_detail.html
└── static/
    └── portfolio/
        ├── favicon.svg
        └── assets/
            ├── index.js
            ├── index.css
            └── aistudio/
                └── Stylish_Portrait_with_Dream_Big_Typography-removebg-preview_dd950435.png
```

## 1. Import Into Your Existing Django Project
You can either copy this entire `django_integration/` folder into your Django project (and add `'django_integration'` to `INSTALLED_APPS`), or copy the files into your existing portfolio app.

In your root `urls.py`:
```python
from django.urls import include, path

handler404 = 'django_integration.views.custom_404'

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', include('django_integration.urls')),
]
```

In your `settings.py`:
```python
PORTFOLIO_CANONICAL_DOMAIN = 'https://your-domain.com'
# Optional: set your real WhatsApp number to show the direct Chat on WhatsApp button
# PORTFOLIO_WHATSAPP_NUMBER = '+91 XXXXXXXXXX'
```

## 2. Migrate Your Existing Database (Preserves Existing Data)
```bash
python manage.py makemigrations
python manage.py migrate
```

Backfill SEO slugs once for any existing `Project` rows created before `slug` was added:
```python
from django_integration.models import Project
for p in Project.objects.filter(slug=''):
    p.save()
```

## 3. Re-syncing Static Assets After Frontend Edits
Whenever you update React components (`src/`), run `npm run build` and copy the compiled JS/CSS into `django_integration/static/portfolio/assets/index.js` and `index.css` (plus run `python manage.py collectstatic` in production).

## 4. Google Search Console Preparation
1. Deploy on HTTPS and verify your domain in Google Search Console.
2. Submit `https://your-domain.com/sitemap.xml` under **Indexing -> Sitemaps**.
3. Use **URL Inspection** to verify `/` and individual `/projects/<slug>/` pages can be crawled by Googlebot without `noindex` or `robots.txt` blocks.
4. Check Search Console reports over time as Googlebot crawls and indexes pages.

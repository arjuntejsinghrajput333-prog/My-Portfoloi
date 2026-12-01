import json
from xml.sax.saxutils import escape as xml_escape

from django.conf import settings
from django.contrib.admin.views.decorators import staff_member_required
from django.http import HttpResponse, JsonResponse
from django.shortcuts import render
from django.utils.text import slugify
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .forms import ContactMessageForm
from .models import ContactMessage, Education, Project, Service, Skill, Testimonial

HOMEPAGE_SEO_TITLE = 'Arjun Rajput | Data Science Student & Python Django Developer'
HOMEPAGE_SEO_DESCRIPTION = (
    'Portfolio of Arjun Rajput, Data Science student and Python/Django developer. '
    'Explore real web applications, SQL databases, and freelance services.'
)
HOMEPAGE_SEO_KEYWORDS = (
    'Arjun Rajput, Python Developer, Django Developer, Data Science Student, '
    'SQL, Web Application Development, Portfolio'
)
PORTRAIT_STATIC_PATH = (
    '/static/portfolio/assets/aistudio/'
    'Stylish_Portrait_with_Dream_Big_Typography-removebg-preview_dd950435.png'
)


def _canonical_origin(request) -> str:
    configured = getattr(settings, 'PORTFOLIO_CANONICAL_DOMAIN', '').strip().rstrip('/')
    if configured:
        return configured
    host = request.get_host()
    hostname = host.split(':')[0].lower()
    if hostname in ('localhost', '127.0.0.1'):
        return f"{request.scheme}://{host}"
    return f"https://{host}"


def _safe_json_ld(data: dict) -> str:
    return json.dumps(data, ensure_ascii=False).replace('</', '<\\/')


def _serialize_skill(skill: Skill) -> dict:
    return {
        'id': skill.id,
        'name': skill.name,
        'category': getattr(skill, 'category', 'Technical Skill'),
        'proficiency': getattr(skill, 'proficiency', 85),
        'order': getattr(skill, 'order', 0),
    }


def _serialize_service(service: Service) -> dict:
    return {
        'id': service.id,
        'title': service.title,
        'description': service.description,
        'icon_name': getattr(service, 'icon_name', 'Globe'),
        'technologies': service.tech_list() if hasattr(service, 'tech_list') else [],
        'order': getattr(service, 'order', 0),
    }


def _serialize_project(project: Project) -> dict:
    techs = (
        project.tech_list()
        if hasattr(project, 'tech_list')
        else [t.strip() for t in str(project.technologies).split(',') if t.strip()]
    )
    features = (
        project.feature_list()
        if hasattr(project, 'feature_list')
        else []
    )
    img_url = (
        project.resolved_image_url()
        if hasattr(project, 'resolved_image_url')
        else (project.image.url if getattr(project, 'image', None) else getattr(project, 'image_url', ''))
    )
    client_photo_url = (
        project.resolved_client_photo_url()
        if hasattr(project, 'resolved_client_photo_url')
        else (project.client_photo.url if getattr(project, 'client_photo', None) else getattr(project, 'client_photo_url', ''))
    )
    slug = getattr(project, 'slug', '') or slugify(project.title) or f"project-{project.id}"
    return {
        'id': project.id,
        'title': project.title,
        'slug': slug,
        'project_type': getattr(project, 'project_type', 'personal') or 'personal',
        'client_name': getattr(project, 'client_name', '') or '',
        'client_photo_url': client_photo_url,
        'description': project.description,
        'features': features,
        'technologies': techs,
        'image_url': img_url,
        'gallery_images': list(getattr(project, 'gallery_images', []) or []),
        'image_fit': getattr(project, 'image_fit', 'cover') or 'cover',
        'github_url': getattr(project, 'github_url', '') or '',
        'live_url': getattr(project, 'live_url', '') or '',
        'instagram_url': getattr(project, 'instagram_url', '') or '',
        'youtube_url': getattr(project, 'youtube_url', '') or '',
        'featured': bool(getattr(project, 'featured', False)),
        'seo_title': getattr(project, 'seo_title', '') or '',
        'seo_description': getattr(project, 'seo_description', '') or '',
        'created_at': project.created_at.strftime('%Y-%m-%d') if getattr(project, 'created_at', None) else '',
        'updated_at': project.updated_at.strftime('%Y-%m-%d') if getattr(project, 'updated_at', None) else '',
    }


def _serialize_contact(contact: ContactMessage) -> dict:
    return {
        'id': contact.id,
        'name': contact.name,
        'email': contact.email,
        'whatsapp_number': contact.whatsapp_number,
        'preferred_contact': contact.preferred_contact,
        'subject': contact.subject,
        'message': contact.message,
        'created_at': contact.created_at.isoformat() if contact.created_at else '',
        'is_read': bool(contact.is_read),
    }


def _serialize_education(edu: Education) -> dict:
    return {
        'id': edu.id,
        'degree': edu.degree,
        'institution': edu.institution,
        'program_partner': getattr(edu, 'program_partner', ''),
        'period': getattr(edu, 'period', ''),
        'description': getattr(edu, 'description', ''),
    }


def _serialize_review(review: Testimonial) -> dict:
    avatar = (
        review.avatar.url
        if getattr(review, 'avatar', None)
        else getattr(review, 'avatar_url', '') or ''
    )
    proj_img = (
        review.project_image.url
        if getattr(review, 'project_image', None)
        else getattr(review, 'project_image_url', '') or ''
    )
    return {
        'id': review.id,
        'author_name': review.author_name,
        'role_or_company': getattr(review, 'role_or_company', ''),
        'project_name': getattr(review, 'project_name', '') or '',
        'quote': review.quote,
        'rating': getattr(review, 'rating', 5),
        'avatar_url': avatar,
        'project_image_url': proj_img,
        'live_url': getattr(review, 'live_url', '') or '',
        'instagram_url': getattr(review, 'instagram_url', '') or '',
        'youtube_url': getattr(review, 'youtube_url', '') or '',
        'is_approved': bool(review.is_approved),
        'created_at': review.created_at.strftime('%Y-%m-%d') if getattr(review, 'created_at', None) else '',
    }


def _build_portfolio_payload(request) -> dict:
    is_staff = bool(request.user.is_authenticated and request.user.is_staff)
    reviews_qs = (
        Testimonial.objects.all()
        if is_staff
        else Testimonial.objects.filter(is_approved=True)
    )

    return {
        'skills': [_serialize_skill(s) for s in Skill.objects.all()],
        'services': [_serialize_service(sv) for sv in Service.objects.all()],
        'projects': [_serialize_project(p) for p in Project.objects.all()],
        'education': [_serialize_education(e) for e in Education.objects.all()],
        'reviews': [_serialize_review(r) for r in reviews_qs],
        'whatsappNumber': getattr(settings, 'PORTFOLIO_WHATSAPP_NUMBER', ''),
        'portraitUrl': PORTRAIT_STATIC_PATH,
        'isDjangoConnected': True,
        'isStaffAuthenticated': is_staff,
    }


def portfolio_home(request):
    initial_data = _build_portfolio_payload(request)
    origin = _canonical_origin(request)
    canonical_url = f"{origin}/"
    og_image_url = f"{origin}{PORTRAIT_STATIC_PATH}"

    skill_names = [s['name'] for s in initial_data['skills']] or [
        'Python',
        'Django',
        'Data Science',
        'SQL',
        'Excel',
        'HTML',
        'CSS',
    ]

    homepage_schema = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Person',
                '@id': f"{canonical_url}#person",
                'name': 'Arjun Rajput',
                'jobTitle': 'Data Science Student & Python Developer',
                'description': HOMEPAGE_SEO_DESCRIPTION,
                'url': canonical_url,
                'image': og_image_url,
                'email': 'mailto:arjuntejsinghrajput333@gmail.com',
                'sameAs': [
                    'https://github.com/arjuntejsinghrajput333-prog',
                    'https://linkedin.com/in/arjunrajput',
                ],
                'alumniOf': {
                    '@type': 'CollegeOrUniversity',
                    'name': 'Mangalayatan University',
                },
                'knowsAbout': skill_names,
            },
            {
                '@type': 'WebSite',
                '@id': f"{canonical_url}#website",
                'name': 'Arjun Rajput Portfolio',
                'url': canonical_url,
                'description': HOMEPAGE_SEO_DESCRIPTION,
                'publisher': {'@id': f"{canonical_url}#person"},
            },
        ],
    }

    context = {
        'initial_portfolio_json': json.dumps(initial_data),
        'seo_title': HOMEPAGE_SEO_TITLE,
        'seo_description': HOMEPAGE_SEO_DESCRIPTION,
        'seo_keywords': HOMEPAGE_SEO_KEYWORDS,
        'canonical_url': canonical_url,
        'og_image_url': og_image_url,
        'homepage_json_ld_str': _safe_json_ld(homepage_schema),
        'ssr_projects': Project.objects.all(),
        'ssr_skills': Skill.objects.all(),
        'ssr_services': Service.objects.all(),
        'ssr_education': Education.objects.all(),
    }
    return render(request, 'portfolio/index.html', context)


@require_GET
def project_detail(request, slug: str):
    project = Project.objects.filter(slug=slug).first()
    if project is None:
        return custom_404(request)
    related_projects = Project.objects.exclude(pk=project.pk)[:3]

    origin = _canonical_origin(request)
    canonical_url = f"{origin}{project.get_absolute_url()}"
    raw_img = project.resolved_image_url()
    if raw_img.startswith('http'):
        og_image_url = raw_img
    elif raw_img:
        og_image_url = f"{origin}{raw_img}"
    else:
        og_image_url = f"{origin}{PORTRAIT_STATIC_PATH}"

    seo_title = project.resolved_seo_title()
    seo_description = project.resolved_seo_description()
    techs = project.tech_list()

    project_node: dict = {
        '@type': 'SoftwareApplication' if project.live_url else 'CreativeWork',
        'name': project.title,
        'description': seo_description,
        'url': canonical_url,
        'author': {
            '@type': 'Person',
            'name': 'Arjun Rajput',
            'url': f"{origin}/",
        },
        'keywords': ', '.join(techs),
    }
    if raw_img:
        project_node['image'] = og_image_url
    if project.github_url:
        project_node['codeRepository'] = project.github_url
    if project.live_url:
        project_node['applicationCategory'] = 'WebApplication'
        project_node['operatingSystem'] = 'Web'
        project_node['installUrl'] = project.live_url
    if project.created_at:
        project_node['datePublished'] = project.created_at.strftime('%Y-%m-%d')
    if project.updated_at:
        project_node['dateModified'] = project.updated_at.strftime('%Y-%m-%d')

    breadcrumb_node = {
        '@type': 'BreadcrumbList',
        'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': f"{origin}/"},
            {'@type': 'ListItem', 'position': 2, 'name': 'Projects', 'item': f"{origin}/#projects"},
            {'@type': 'ListItem', 'position': 3, 'name': project.title, 'item': canonical_url},
        ],
    }

    context = {
        'project': project,
        'technologies': techs,
        'features': project.feature_list(),
        'project_image_url': raw_img,
        'related_projects': related_projects,
        'seo_title': seo_title,
        'seo_description': seo_description,
        'canonical_url': canonical_url,
        'og_image_url': og_image_url,
        'home_url': f"{origin}/",
        'project_json_ld_str': _safe_json_ld(
            {'@context': 'https://schema.org', '@graph': [project_node, breadcrumb_node]}
        ),
    }
    return render(request, 'portfolio/project_detail.html', context)


@require_GET
def sitemap_xml(request):
    origin = _canonical_origin(request)
    projects = Project.objects.exclude(slug='').order_by('-updated_at', '-created_at')

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '  <url>',
        f'    <loc>{xml_escape(f"{origin}/")}</loc>',
        '    <changefreq>weekly</changefreq>',
        '    <priority>1.0</priority>',
        '  </url>',
    ]

    for project in projects:
        loc = xml_escape(f"{origin}{project.get_absolute_url()}")
        lastmod_dt = project.updated_at or project.created_at
        lines.append('  <url>')
        lines.append(f'    <loc>{loc}</loc>')
        if lastmod_dt:
            lines.append(f'    <lastmod>{lastmod_dt.strftime("%Y-%m-%d")}</lastmod>')
        lines.append('    <changefreq>monthly</changefreq>')
        lines.append('    <priority>0.8</priority>')
        lines.append('  </url>')

    lines.append('</urlset>')
    return HttpResponse('\n'.join(lines), content_type='application/xml; charset=utf-8')


@require_GET
def robots_txt(request):
    origin = _canonical_origin(request)
    content = '\n'.join([
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin/',
        'Disallow: /admin@',
        'Disallow: /api/',
        'Disallow: /accounts/',
        'Disallow: /login/',
        '',
        f'Sitemap: {origin}/sitemap.xml',
    ])
    return HttpResponse(content, content_type='text/plain; charset=utf-8')


def custom_404(request, exception=None):
    return render(request, '404.html', status=404)


@require_GET
def portfolio_data_api(request):
    return JsonResponse(_build_portfolio_payload(request))


@require_POST
def contact_submit_api(request):
    try:
        payload = json.loads(request.body.decode('utf-8'))
    except (json.JSONDecodeError, UnicodeDecodeError):
        payload = request.POST

    form = ContactMessageForm(payload)
    if form.is_valid():
        form.save()
        return JsonResponse(
            {
                'ok': True,
                'message': 'Thank you! Your message has been saved and delivered.',
            },
            status=201,
        )

    errors = {field: msgs[0] for field, msgs in form.errors.items()}
    return JsonResponse(
        {
            'ok': False,
            'message': 'Please correct the highlighted fields.',
            'errors': errors,
        },
        status=400,
    )


@require_POST
def review_submit_api(request):
    try:
        data = json.loads(request.body.decode('utf-8'))
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({'ok': False, 'message': 'Invalid request body.'}, status=400)

    author_name = str(data.get('author_name', '')).strip()
    quote = str(data.get('quote', '')).strip()
    if not author_name or len(quote) < 5:
        return JsonResponse(
            {
                'ok': False,
                'message': 'Please enter your name and at least 5 characters of feedback.',
            },
            status=400,
        )

    Testimonial.objects.create(
        author_name=author_name[:120],
        role_or_company=str(data.get('role_or_company', '')).strip()[:160],
        project_name=str(data.get('project_name', '')).strip()[:160],
        quote=quote[:2000],
        rating=min(5, max(1, int(data.get('rating', 5) or 5))),
        avatar_url=str(data.get('avatar_url', '')).strip(),
        project_image_url=str(data.get('project_image_url', '')).strip(),
        live_url=str(data.get('live_url', '')).strip(),
        instagram_url=str(data.get('instagram_url', '')).strip(),
        youtube_url=str(data.get('youtube_url', '')).strip(),
        is_approved=False,
    )
    return JsonResponse(
        {
            'ok': True,
            'message': 'Thank you! Your review has been submitted and will appear once checked and approved.',
        },
        status=201,
    )


@staff_member_required
@require_GET
def admin_dashboard_api(request):
    return JsonResponse({
        'skills': [_serialize_skill(s) for s in Skill.objects.all()],
        'projects': [_serialize_project(p) for p in Project.objects.all()],
        'reviews': [_serialize_review(r) for r in Testimonial.objects.all()],
        'contactMessages': [_serialize_contact(c) for c in ContactMessage.objects.all()],
    })


@staff_member_required
@require_http_methods(['POST'])
def admin_project_create(request):
    data = json.loads(request.body.decode('utf-8'))
    techs = data.get('technologies', [])
    tech_str = ', '.join(techs) if isinstance(techs, list) else str(techs)
    features = data.get('features', [])
    features_str = '\n'.join(features) if isinstance(features, list) else str(features)
    project_type = 'client' if data.get('project_type') == 'client' else 'personal'
    client_name = data.get('client_name', '').strip() if project_type == 'client' else ''
    gallery = [str(u).strip() for u in (data.get('gallery_images') or []) if str(u).strip()][:10]
    image_fit = data.get('image_fit') if data.get('image_fit') in ('cover', 'contain', 'top') else 'cover'
    project = Project.objects.create(
        title=data['title'].strip(),
        project_type=project_type,
        client_name=client_name,
        client_photo_url=data.get('client_photo_url', '').strip() if project_type == 'client' else '',
        description=data['description'].strip(),
        features=features_str,
        technologies=tech_str,
        image_url=data.get('image_url', '').strip(),
        gallery_images=gallery,
        image_fit=image_fit,
        github_url=data.get('github_url', '').strip(),
        live_url=data.get('live_url', '').strip(),
        instagram_url=data.get('instagram_url', '').strip(),
        youtube_url=data.get('youtube_url', '').strip(),
        featured=bool(data.get('featured', False)),
        seo_title=data.get('seo_title', '').strip(),
        seo_description=data.get('seo_description', '').strip(),
    )
    return JsonResponse({'ok': True, 'project': _serialize_project(project)}, status=201)


@staff_member_required
@require_http_methods(['PUT', 'DELETE'])
def admin_project_detail(request, pk: int):
    project = Project.objects.filter(pk=pk).first()
    if not project:
        return JsonResponse({'error': 'Project not found.'}, status=404)

    if request.method == 'DELETE':
        project.delete()
        return JsonResponse({'ok': True})

    data = json.loads(request.body.decode('utf-8'))
    techs = data.get('technologies', [])
    features = data.get('features', [])
    project.title = data.get('title', project.title).strip()
    if 'project_type' in data:
        project.project_type = 'client' if data['project_type'] == 'client' else 'personal'
    if 'client_name' in data:
        project.client_name = (
            data.get('client_name', '').strip()
            if project.project_type == 'client'
            else ''
        )
    if 'client_photo_url' in data:
        project.client_photo_url = (
            data.get('client_photo_url', '').strip()
            if project.project_type == 'client'
            else ''
        )
    project.description = data.get('description', project.description).strip()
    if 'features' in data:
        project.features = '\n'.join(features) if isinstance(features, list) else str(features)
    project.technologies = ', '.join(techs) if isinstance(techs, list) else str(techs)
    project.image_url = data.get('image_url', project.image_url).strip()
    if 'gallery_images' in data and isinstance(data['gallery_images'], list):
        project.gallery_images = [str(u).strip() for u in data['gallery_images'] if str(u).strip()][:10]
    if data.get('image_fit') in ('cover', 'contain', 'top'):
        project.image_fit = data['image_fit']
    project.github_url = data.get('github_url', project.github_url).strip()
    project.live_url = data.get('live_url', project.live_url).strip()
    if 'instagram_url' in data:
        project.instagram_url = data.get('instagram_url', '').strip()
    if 'youtube_url' in data:
        project.youtube_url = data.get('youtube_url', '').strip()
    project.featured = bool(data.get('featured', project.featured))
    if 'seo_title' in data:
        project.seo_title = data.get('seo_title', '').strip()
    if 'seo_description' in data:
        project.seo_description = data.get('seo_description', '').strip()
    project.save()
    return JsonResponse({'ok': True, 'project': _serialize_project(project)})


@staff_member_required
@require_http_methods(['POST'])
def admin_skill_create(request):
    data = json.loads(request.body.decode('utf-8'))
    skill = Skill.objects.create(
        name=data['name'].strip(),
        category=data.get('category', 'Technical Skill').strip(),
        proficiency=int(data.get('proficiency', 85)),
        order=int(data.get('order', 0)),
    )
    return JsonResponse({'ok': True, 'skill': _serialize_skill(skill)}, status=201)


@staff_member_required
@require_http_methods(['PUT', 'DELETE'])
def admin_skill_delete(request, pk: int):
    skill = Skill.objects.filter(pk=pk).first()
    if not skill:
        return JsonResponse({'error': 'Skill not found.'}, status=404)
    if request.method == 'DELETE':
        skill.delete()
        return JsonResponse({'ok': True})
    data = json.loads(request.body.decode('utf-8'))
    skill.name = data.get('name', skill.name).strip()
    skill.category = data.get('category', skill.category).strip()
    skill.proficiency = int(data.get('proficiency', skill.proficiency))
    skill.order = int(data.get('order', skill.order))
    skill.save()
    return JsonResponse({'ok': True, 'skill': _serialize_skill(skill)})


@staff_member_required
@require_http_methods(['POST'])
def admin_review_create(request):
    data = json.loads(request.body.decode('utf-8'))
    review = Testimonial.objects.create(
        author_name=data['author_name'].strip(),
        role_or_company=data.get('role_or_company', '').strip(),
        project_name=data.get('project_name', '').strip(),
        quote=data['quote'].strip(),
        rating=min(5, max(1, int(data.get('rating', 5)))),
        avatar_url=data.get('avatar_url', '').strip(),
        project_image_url=data.get('project_image_url', '').strip(),
        live_url=data.get('live_url', '').strip(),
        instagram_url=data.get('instagram_url', '').strip(),
        youtube_url=data.get('youtube_url', '').strip(),
        is_approved=bool(data.get('is_approved', True)),
    )
    return JsonResponse({'ok': True, 'review': _serialize_review(review)}, status=201)


@staff_member_required
@require_http_methods(['PUT', 'PATCH', 'DELETE'])
def admin_review_toggle(request, pk: int):
    review = Testimonial.objects.filter(pk=pk).first()
    if not review:
        return JsonResponse({'error': 'Review not found.'}, status=404)
    if request.method == 'DELETE':
        review.delete()
        return JsonResponse({'ok': True})
    data = json.loads(request.body.decode('utf-8'))
    if request.method == 'PUT':
        review.author_name = data.get('author_name', review.author_name).strip()
        review.role_or_company = data.get('role_or_company', review.role_or_company).strip()
        review.project_name = data.get('project_name', review.project_name).strip()
        review.quote = data.get('quote', review.quote).strip()
        review.rating = min(5, max(1, int(data.get('rating', review.rating))))
        review.avatar_url = data.get('avatar_url', review.avatar_url).strip()
        review.project_image_url = data.get('project_image_url', review.project_image_url).strip()
        review.live_url = data.get('live_url', review.live_url).strip()
        review.instagram_url = data.get('instagram_url', review.instagram_url).strip()
        review.youtube_url = data.get('youtube_url', review.youtube_url).strip()
        if 'is_approved' in data:
            review.is_approved = bool(data['is_approved'])
    else:
        review.is_approved = bool(data.get('is_approved', not review.is_approved))
    review.save()
    return JsonResponse({'ok': True, 'review': _serialize_review(review)})


@staff_member_required
@require_http_methods(['PATCH', 'DELETE'])
def admin_contact_detail(request, pk: int):
    contact = ContactMessage.objects.filter(pk=pk).first()
    if not contact:
        return JsonResponse({'error': 'Contact submission not found.'}, status=404)
    if request.method == 'DELETE':
        contact.delete()
        return JsonResponse({'ok': True})
    data = json.loads(request.body.decode('utf-8'))
    contact.is_read = bool(data.get('is_read', not contact.is_read))
    contact.save()
    return JsonResponse({'ok': True, 'contact': _serialize_contact(contact)})

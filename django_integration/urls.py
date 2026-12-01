from django.urls import path, re_path
from . import views

urlpatterns = [
    path('', views.portfolio_home, name='portfolio-home'),
    path('admin@', views.portfolio_home, name='admin-spa-entry'),
    path('admin@/', views.portfolio_home, name='admin-spa-entry-slash'),
    path('projects/<slug:slug>/', views.project_detail, name='project-detail'),
    path('sitemap.xml', views.sitemap_xml, name='sitemap-xml'),
    path('robots.txt', views.robots_txt, name='robots-txt'),
    path('404/', views.custom_404, name='page-not-found'),
    path('api/portfolio/', views.portfolio_data_api, name='portfolio-data-api'),
    path('api/contact/', views.contact_submit_api, name='portfolio-contact-api'),
    path('api/reviews/', views.review_submit_api, name='portfolio-review-submit-api'),
    path('api/admin/dashboard/', views.admin_dashboard_api, name='admin-dashboard-api'),
    path('api/admin/projects/', views.admin_project_create, name='admin-project-create'),
    path('api/admin/projects/<int:pk>/', views.admin_project_detail, name='admin-project-detail'),
    path('api/admin/skills/', views.admin_skill_create, name='admin-skill-create'),
    path('api/admin/skills/<int:pk>/', views.admin_skill_delete, name='admin-skill-delete'),
    path('api/admin/reviews/', views.admin_review_create, name='admin-review-create'),
    path('api/admin/reviews/<int:pk>/', views.admin_review_toggle, name='admin-review-toggle'),
    path('api/admin/contacts/<int:pk>/', views.admin_contact_detail, name='admin-contact-detail'),
    re_path(
        r'^(?!admin/|static/|media/|accounts/|login/).*$',
        views.custom_404,
        name='not-found-fallback',
    ),
]

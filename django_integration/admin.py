from django.contrib import admin
from .models import ContactMessage, Education, Project, Service, Skill, Testimonial


@admin.register(Skill)
class SkillAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'proficiency', 'order')
    list_editable = ('proficiency', 'order')
    search_fields = ('name', 'category')


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ('title', 'icon_name', 'technologies', 'order')
    list_editable = ('order',)
    search_fields = ('title', 'description', 'technologies')


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ('title', 'project_type', 'client_name', 'slug', 'featured', 'updated_at')
    list_filter = ('project_type', 'featured', 'created_at', 'updated_at')
    list_editable = ('featured',)
    search_fields = ('title', 'client_name', 'slug', 'description', 'technologies')
    prepopulated_fields = {'slug': ('title',)}
    fieldsets = (
        (
            'Project Details',
            {
                'fields': (
                    'title',
                    'slug',
                    'project_type',
                    'client_name',
                    'description',
                    'features',
                    'technologies',
                    'featured',
                )
            },
        ),
        (
            'Screenshots & Links',
            {
                'fields': ('image', 'image_url', 'github_url', 'live_url'),
            },
        ),
        (
            'SEO Overrides (Optional)',
            {
                'classes': ('collapse',),
                'fields': ('seo_title', 'seo_description'),
            },
        ),
    )


@admin.register(Education)
class EducationAdmin(admin.ModelAdmin):
    list_display = ('degree', 'institution', 'program_partner', 'period')


@admin.register(Testimonial)
class TestimonialAdmin(admin.ModelAdmin):
    list_display = ('author_name', 'role_or_company', 'rating', 'is_approved', 'created_at')
    list_filter = ('is_approved', 'rating')
    list_editable = ('is_approved',)
    search_fields = ('author_name', 'role_or_company', 'quote')
    actions = ('approve_selected_reviews', 'hide_selected_reviews')

    @admin.action(description='Approve selected customer reviews for public display')
    def approve_selected_reviews(self, request, queryset):
        queryset.update(is_approved=True)

    @admin.action(description='Hide selected customer reviews from public display')
    def hide_selected_reviews(self, request, queryset):
        queryset.update(is_approved=False)


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = (
        'name',
        'email',
        'whatsapp_number',
        'preferred_contact',
        'subject',
        'created_at',
        'is_read',
    )
    list_filter = ('preferred_contact', 'is_read', 'created_at')
    list_editable = ('is_read',)
    search_fields = ('name', 'email', 'whatsapp_number', 'subject', 'message')
    readonly_fields = (
        'name',
        'email',
        'whatsapp_number',
        'preferred_contact',
        'subject',
        'message',
        'created_at',
    )

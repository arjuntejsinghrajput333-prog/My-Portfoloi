from django.db import models
from django.utils.text import slugify


class Skill(models.Model):
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=100, default='Technical Skill')
    proficiency = models.PositiveSmallIntegerField(default=85)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'id']

    def __str__(self) -> str:
        return f"{self.name} ({self.proficiency}%)"


class Service(models.Model):
    ICON_CHOICES = [
        ('Globe', 'Website'),
        ('UserCheck', 'Portfolio'),
        ('Building2', 'Business'),
        ('LayoutTemplate', 'Frontend'),
        ('ServerCog', 'Backend'),
        ('AppWindow', 'Web App'),
        ('RefreshCw', 'Redesign'),
        ('Database', 'Database'),
        ('ShieldCheck', 'Admin Dashboard'),
    ]

    title = models.CharField(max_length=160)
    description = models.TextField()
    icon_name = models.CharField(max_length=40, choices=ICON_CHOICES, default='Globe')
    technologies = models.CharField(
        max_length=250,
        blank=True,
        help_text="Comma-separated list, e.g. Python, Django, SQL",
    )
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'id']

    def tech_list(self) -> list[str]:
        return [t.strip() for t in self.technologies.split(',') if t.strip()]

    def __str__(self) -> str:
        return self.title


class Project(models.Model):
    PROJECT_TYPE_CHOICES = [
        ('personal', 'Personal Project'),
        ('client', 'Client Project'),
    ]
    IMAGE_FIT_CHOICES = [
        ('cover', 'Fill Box (Cover)'),
        ('contain', 'Full Image (No Crop)'),
        ('top', 'Top Focus'),
    ]

    title = models.CharField(max_length=200)
    slug = models.SlugField(
        max_length=220,
        unique=True,
        blank=True,
        help_text="Auto-generated SEO URL slug from project title (e.g. my-django-app).",
    )
    project_type = models.CharField(
        max_length=20,
        choices=PROJECT_TYPE_CHOICES,
        default='personal',
    )
    client_name = models.CharField(
        max_length=120,
        blank=True,
        help_text="Optional client or company name for Client Projects.",
    )
    client_photo = models.ImageField(upload_to='clients/', blank=True, null=True)
    client_photo_url = models.URLField(blank=True)
    description = models.TextField()
    features = models.TextField(
        blank=True,
        help_text="Optional real project features, entered one per line.",
    )
    technologies = models.CharField(
        max_length=300,
        help_text="Comma-separated list, e.g. Python, Django, SQL",
    )
    image = models.ImageField(upload_to='projects/', blank=True, null=True)
    image_url = models.URLField(blank=True)
    gallery_images = models.JSONField(default=list, blank=True)
    image_fit = models.CharField(
        max_length=20,
        choices=IMAGE_FIT_CHOICES,
        default='cover',
    )
    github_url = models.URLField(blank=True)
    live_url = models.URLField(blank=True)
    instagram_url = models.URLField(blank=True)
    youtube_url = models.URLField(blank=True)
    featured = models.BooleanField(default=False)
    seo_title = models.CharField(
        max_length=160,
        blank=True,
        help_text="Optional custom SEO <title>. Defaults to '<Title> | Project by Arjun Rajput'.",
    )
    seo_description = models.CharField(
        max_length=300,
        blank=True,
        help_text="Optional custom meta description. Defaults to a concise summary of the project description.",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-featured', '-created_at']

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.title) or 'project'
            candidate = base_slug
            counter = 2
            while Project.objects.filter(slug=candidate).exclude(pk=self.pk).exists():
                candidate = f"{base_slug}-{counter}"
                counter += 1
            self.slug = candidate
        super().save(*args, **kwargs)

    def get_absolute_url(self) -> str:
        return f"/projects/{self.slug}/"

    def tech_list(self) -> list[str]:
        return [t.strip() for t in self.technologies.split(',') if t.strip()]

    def feature_list(self) -> list[str]:
        return [line.strip() for line in self.features.splitlines() if line.strip()]

    def resolved_image_url(self) -> str:
        if self.image:
            return self.image.url
        return self.image_url or ''

    def resolved_client_photo_url(self) -> str:
        if self.client_photo:
            return self.client_photo.url
        return self.client_photo_url or ''

    def resolved_seo_title(self) -> str:
        if self.seo_title.strip():
            return self.seo_title.strip()
        return f"{self.title} | Project by Arjun Rajput"

    def resolved_seo_description(self, max_len: int = 155) -> str:
        source = self.seo_description.strip() or ' '.join(self.description.split())
        if len(source) <= max_len:
            return source
        truncated = source[: max_len - 1]
        if ' ' in truncated:
            truncated = truncated.rsplit(' ', 1)[0]
        return f"{truncated.strip()}..."

    def __str__(self) -> str:
        return self.title


class Education(models.Model):
    degree = models.CharField(max_length=200)
    institution = models.CharField(max_length=200)
    program_partner = models.CharField(max_length=200, blank=True)
    period = models.CharField(max_length=100, blank=True)
    description = models.TextField(blank=True)

    class Meta:
        verbose_name_plural = 'Education'

    def __str__(self) -> str:
        return f"{self.degree} — {self.institution}"


class Testimonial(models.Model):
    author_name = models.CharField(max_length=120)
    role_or_company = models.CharField(max_length=160, blank=True)
    project_name = models.CharField(max_length=160, blank=True)
    quote = models.TextField()
    rating = models.PositiveSmallIntegerField(default=5)
    avatar = models.ImageField(upload_to='clients/', blank=True, null=True)
    avatar_url = models.URLField(blank=True)
    project_image = models.ImageField(upload_to='client_projects/', blank=True, null=True)
    project_image_url = models.URLField(blank=True)
    live_url = models.URLField(blank=True)
    instagram_url = models.URLField(blank=True)
    youtube_url = models.URLField(blank=True)
    is_approved = models.BooleanField(
        default=False,
        help_text="Only Admin-approved reviews are shown on the public website.",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self) -> str:
        status = "Approved" if self.is_approved else "Pending"
        return f"{self.author_name} [{status}]"


class ContactMessage(models.Model):
    CONTACT_PREFERENCE_CHOICES = [
        ('email', 'Email'),
        ('whatsapp', 'WhatsApp'),
        ('both', 'Both Email & WhatsApp'),
    ]

    name = models.CharField(max_length=120)
    email = models.EmailField()
    whatsapp_number = models.CharField(max_length=25, blank=True)
    preferred_contact = models.CharField(
        max_length=20,
        choices=CONTACT_PREFERENCE_CHOICES,
        default='email',
    )
    subject = models.CharField(max_length=200)
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    class Meta:
        ordering = ['-created_at']

    def __str__(self) -> str:
        return f"{self.name} — {self.subject}"

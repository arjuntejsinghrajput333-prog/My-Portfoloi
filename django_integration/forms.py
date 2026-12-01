import re
from django import forms
from .models import ContactMessage


class ContactMessageForm(forms.ModelForm):
    class Meta:
        model = ContactMessage
        fields = [
            'name',
            'email',
            'whatsapp_number',
            'preferred_contact',
            'subject',
            'message',
        ]

    def clean_whatsapp_number(self):
        number = (self.cleaned_data.get('whatsapp_number') or '').strip()
        if not number:
            return ''
        digits = re.sub(r'\D', '', number)
        if len(digits) < 7 or len(digits) > 15:
            raise forms.ValidationError(
                'Please enter a valid WhatsApp number (7 to 15 digits).'
            )
        return number

    def clean_message(self):
        message = self.cleaned_data.get('message', '').strip()
        if len(message) < 10:
            raise forms.ValidationError('Please enter a message of at least 10 characters.')
        return message

    def clean(self):
        cleaned = super().clean()
        preferred = cleaned.get('preferred_contact', 'email')
        whatsapp = (cleaned.get('whatsapp_number') or '').strip()
        if preferred in ('whatsapp', 'both') and not whatsapp:
            self.add_error(
                'whatsapp_number',
                'Please enter your WhatsApp number for WhatsApp replies.',
            )
        return cleaned

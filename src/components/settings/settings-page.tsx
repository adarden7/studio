
'use client';

import { useLocalStorage } from '@/hooks/use-local-storage';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { SidebarTrigger } from '../ui/sidebar';

type ChurchInfo = {
  name: string;
  website: string;
  address: string;
  city: string;
  phone: string;
  socials: {
    twitter: string;
    facebook: string;
  };
};

const INITIAL_STATE: ChurchInfo = {
  name: '',
  website: '',
  address: '',
  city: '',
  phone: '',
  socials: {
    twitter: '',
    facebook: '',
  },
};

export function SettingsPage() {
  const [churchInfo, setChurchInfo] = useLocalStorage<ChurchInfo>('church-info', INITIAL_STATE);
  const { toast } = useToast();

  const handleChange = (field: keyof ChurchInfo, value: string) => {
    setChurchInfo(prev => ({ ...prev, [field]: value }));
  };

  const handleSocialChange = (platform: 'twitter' | 'facebook', value: string) => {
    setChurchInfo(prev => ({
      ...prev,
      socials: { ...prev.socials, [platform]: value },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // The useLocalStorage hook already saves on change, but we can show a toast here.
    toast({
      title: "Settings Saved",
      description: "Your church information has been updated.",
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <h2 className="text-3xl font-bold tracking-tight">Settings</h2>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Church Information</CardTitle>
                <CardDescription>Manage your church's public information. This data may be used in future analysis and reports.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="church-name">Church Name</Label>
                            <Input id="church-name" value={churchInfo.name} onChange={e => handleChange('name', e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="church-website">Website</Label>
                            <Input id="church-website" type="url" value={churchInfo.website} onChange={e => handleChange('website', e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="church-address">Address</Label>
                            <Input id="church-address" value={churchInfo.address} onChange={e => handleChange('address', e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="church-city">City</Label>
                            <Input id="church-city" value={churchInfo.city} onChange={e => handleChange('city', e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="church-phone">Phone Number</Label>
                            <Input id="church-phone" type="tel" value={churchInfo.phone} onChange={e => handleChange('phone', e.target.value)} />
                        </div>
                    </div>

                    <div className="space-y-4 pt-4">
                        <h3 className="text-lg font-medium">Social Media</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="social-twitter">Twitter / X URL</Label>
                                <Input id="social-twitter" type="url" value={churchInfo.socials.twitter} onChange={e => handleSocialChange('twitter', e.target.value)} placeholder="https://x.com/yourchurch" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="social-facebook">Facebook URL</Label>
                                <Input id="social-facebook" type="url" value={churchInfo.socials.facebook} onChange={e => handleSocialChange('facebook', e.target.value)} placeholder="https://facebook.com/yourchurch" />
                            </div>
                        </div>
                    </div>
                    
                    <div className="flex justify-end pt-4">
                        <Button type="submit">Save Changes</Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    </div>
  );
}

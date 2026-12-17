"use client";

import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Input } from '@neup/components/ui/input';
import { Label } from '@neup/components/ui/label';

export default function OnboardingPage() {
  return (
    <div className="p-4 md:p-6 space-y-6 max-w-2xl mx-auto">
      <header className="text-center md:text-left">
        <h1 className="text-3xl font-bold font-headline">Welcome to Neup.Legis</h1>
        <p className="text-muted-foreground mt-2">Let's get your profile set up to get started.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Complete your Profile</CardTitle>
          <CardDescription>We need a few details to personalize your experience.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name</Label>
              <Input id="firstName" placeholder="John" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name</Label>
              <Input id="lastName" placeholder="Doe" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="role">Role</Label>
            <Input id="role" placeholder="e.g. Attorney, Paralegal, Client" />
          </div>
          <Button className="w-full">Complete Setup</Button>
        </CardContent>
      </Card>
    </div>
  );
}

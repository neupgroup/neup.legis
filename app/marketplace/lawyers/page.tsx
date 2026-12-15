"use client";

import { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@neup/components/ui/avatar";
import { Button } from "@neup/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@neup/components/ui/card";
import { Input } from "@neup/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@neup/components/ui/select";
import { Search } from "lucide-react";
import Image from 'next/image';

const lawyersData = [
  { id: 1, name: "Jessica Miller", expertise: "Corporate Law", region: "New York", language: "English", avatar: "1" },
  { id: 2, name: "David Chen", expertise: "Intellectual Property", region: "California", language: "English, Mandarin", avatar: "2" },
  { id: 3, name: "Maria Garcia", expertise: "Family Law", region: "Florida", language: "English, Spanish", avatar: "3" },
  { id: 4, name: "Ben Carter", expertise: "Criminal Defense", region: "Texas", language: "English", avatar: "4" },
  { id: 5, name: "Emily White", expertise: "Real Estate Law", region: "New York", language: "English", avatar: "5" },
  { id: 6, name: "Raj Patel", expertise: "Immigration Law", region: "California", language: "English, Hindi", avatar: "6" },
  { id: 7, name: "Sophia Rodriguez", expertise: "Corporate Law", region: "Texas", language: "English, Spanish", avatar: "7" },
  { id: 8, name: "Michael Lee", expertise: "Intellectual Property", region: "New York", language: "English, Korean", avatar: "8" },
];

export default function LawyersPage() {
  const [searchTerm, setSearchTerm] = useState('');
  // Add more state for filters if needed

  const filteredLawyers = lawyersData.filter(lawyer =>
    lawyer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    lawyer.expertise.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 md:p-6 space-y-8">
      <header className="text-center">
        <h1 className="text-3xl font-bold font-headline">Lawyer Marketplace</h1>
        <p className="text-muted-foreground mt-2">Find the right legal expert for your needs.</p>
      </header>

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative md:col-span-2 lg:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input 
                placeholder="Search by name or expertise..." 
                className="pl-10" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Filter by region" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ny">New York</SelectItem>
                <SelectItem value="ca">California</SelectItem>
                <SelectItem value="fl">Florida</SelectItem>
                <SelectItem value="tx">Texas</SelectItem>
              </SelectContent>
            </Select>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Filter by urgency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredLawyers.map(lawyer => (
          <Card key={lawyer.id} className="flex flex-col text-center hover:shadow-xl transition-shadow duration-300">
            <CardHeader className="items-center">
              <Avatar className="w-24 h-24 mb-4">
                <Image src={`https://placehold.co/100x100.png`} width={100} height={100} alt={lawyer.name} data-ai-hint="portrait professional" className="object-cover" />
              </Avatar>
              <CardTitle className="font-headline">{lawyer.name}</CardTitle>
              <CardDescription>{lawyer.expertise}</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow">
              <p className="text-sm text-muted-foreground">{lawyer.region}</p>
              <p className="text-sm text-muted-foreground">{lawyer.language}</p>
            </CardContent>
            <CardFooter>
              <Button className="w-full" variant="outline">View Profile</Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}

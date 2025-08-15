'use client';

import { useMemo, useState } from 'react';
import { marketplaceAds, users } from '@/lib/data';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Star } from 'lucide-react';

export default function MarketplacePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  
  const categories = [...new Set(marketplaceAds.map(ad => ad.category))];

  const filteredAds = useMemo(() => {
    return marketplaceAds.filter(ad => {
      const matchesCategory = selectedCategory === 'all' || ad.category.toLowerCase() === selectedCategory;
      const matchesSearch = ad.title.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <Input 
          placeholder="Search ads..." 
          className="flex-1" 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Select
          value={selectedCategory}
          onValueChange={setSelectedCategory}
        >
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map(category => (
              <SelectItem key={category} value={category.toLowerCase()}>{category}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button asChild>
          <Link href="/marketplace/create">Post Ad</Link>
        </Button>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredAds.length > 0 ? (
          filteredAds.map(ad => {
            const seller = users.find(u => u.id === ad.sellerId);
            return (
              <Card key={ad.id} className="flex flex-col overflow-hidden">
                <CardHeader className="p-0">
                  <Image
                    src={ad.image}
                    alt={ad.title}
                    width={400}
                    height={300}
                    className="w-full h-48 object-cover"
                    data-ai-hint={ad.title.split(' ').slice(0, 2).join(' ').toLowerCase()}
                  />
                </CardHeader>
                <CardContent className="p-4 flex-1 flex flex-col">
                  <div className="flex-1">
                    <Badge variant="secondary" className="mb-2">{ad.category}</Badge>
                    <CardTitle className="text-lg mb-2">{ad.title}</CardTitle>
                    <p className="text-2xl font-bold text-primary mb-4">${ad.price.toFixed(2)}</p>
                  </div>
                </CardContent>
                <CardFooter className="p-4 bg-muted/50 flex justify-between items-center">
                   {seller && (
                    <div className="flex items-center gap-2 text-sm">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={seller.avatar} alt={seller.name} />
                        <AvatarFallback>{seller.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span>{seller.name}</span>
                    </div>
                   )}
                   {seller?.rating && (
                     <div className="flex items-center gap-1 text-sm">
                       <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                       <span className="font-semibold">{seller.rating.toFixed(1)}</span>
                       <span className="text-muted-foreground">({seller.reviews})</span>
                     </div>
                   )}
                </CardFooter>
              </Card>
            );
          })
        ) : (
          <div className="col-span-full text-center text-muted-foreground py-10">
            <p>No ads found. Try adjusting your search or filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}

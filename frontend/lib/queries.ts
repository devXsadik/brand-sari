'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchers } from './api';
import { BRIDAL_QUERY, PICK_A_SILK_QUERY, WEAVE_QUERY, rackQuery } from './constants';

export const qk = {
  looks: ['looks'] as const,
  marquee: ['marquee'] as const,
  facets: ['facets'] as const,
  stories: ['stories'] as const,
  muse: ['muse'] as const,
  weaveOffer: ['weave-offer'] as const,
  pickASilk: ['products', PICK_A_SILK_QUERY] as const,
  weave: ['products', WEAVE_QUERY] as const,
  bridal: ['products', BRIDAL_QUERY] as const,
  rack: (key: string) => ['products', rackQuery(key)] as const,
};

export const useLooks = () => useQuery({ queryKey: qk.looks, queryFn: fetchers.looks });
export const useMarquee = () => useQuery({ queryKey: qk.marquee, queryFn: fetchers.marquee });
export const useTestimonials = () => useQuery({ queryKey: ['testimonials'], queryFn: fetchers.testimonials });
export const useFacets = () => useQuery({ queryKey: qk.facets, queryFn: fetchers.facets });
export const useStories = () => useQuery({ queryKey: qk.stories, queryFn: fetchers.stories });
export const useMuse = () => useQuery({ queryKey: qk.muse, queryFn: fetchers.muse });
export const useWeaveOffer = () => useQuery({ queryKey: qk.weaveOffer, queryFn: fetchers.weaveOffer });
export const usePickASilk = () => useQuery({ queryKey: qk.pickASilk, queryFn: () => fetchers.productList(PICK_A_SILK_QUERY) });
export const useWeaveSilks = () => useQuery({ queryKey: qk.weave, queryFn: () => fetchers.productList(WEAVE_QUERY) });
export const useBridalSilks = () => useQuery({ queryKey: qk.bridal, queryFn: () => fetchers.productList(BRIDAL_QUERY) });
export const useRack = (key: string) =>
  useQuery({ queryKey: qk.rack(key), queryFn: () => fetchers.productList(rackQuery(key)), placeholderData: keepPreviousData });

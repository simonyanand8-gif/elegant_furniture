import { z } from 'zod';

export function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim();
}

const cleanString = (min, max) =>
  z.string()
    .transform((v) => sanitizeText(v))
    .refine((v) => v.length >= min && v.length <= max, {
      message: `Length must be between ${min} and ${max} characters`
    });

const phoneSchema = z
  .string()
  .transform((v) => sanitizeText(v))
  .refine((v) => /^[+\d\s\-()]{8,22}$/.test(v), {
    message: 'Անվավեր հեռախոսահամար (օր. +374 99 123456) / Invalid phone number'
  });

export const registerSchema = z.object({
  fullName: cleanString(2, 100),
  email: z.string().trim().toLowerCase().email().max(160),
  phone: phoneSchema,
  password: z.string().min(10).max(128)
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(1).max(128)
}).strict();

export const createOrderSchema = z.object({
  productSlug: cleanString(2, 80),
  colorCode: cleanString(2, 60),
  qualityCode: cleanString(2, 60),
  sizeCode: cleanString(2, 60),
  finishCode: cleanString(2, 60),
  quantity: z.number().int().min(1).max(20).default(1),
  customerName: cleanString(2, 120),
  customerPhone: phoneSchema,
  customerEmail: z.string().trim().toLowerCase().email().max(160),
  deliveryCity: cleanString(2, 80),
  deliveryAddress: cleanString(5, 260),
  paymentMethod: z.enum(['bank_transfer', 'showroom_deposit', 'idram_invoice', 'card_on_delivery']),
  notes: z.string().max(600).optional().transform((v) => (v ? sanitizeText(v) : ''))
}).strict();

export const trackOrderSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^EF-\d{4}-[A-F0-9]{6}$/, 'Անվավեր պատվերի կոդ (օր. EF-2026-A1B2C3)'),
  phoneLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Մուտքագրեք հեռախոսահամարի վերջին 4 թվանշանները')
}).strict();

export const swatchRequestSchema = z.object({
  productSlug: cleanString(2, 80),
  selectedColors: z.array(cleanString(2, 60)).min(1).max(4),
  qualityCode: cleanString(2, 60),
  customerName: cleanString(2, 120),
  customerPhone: phoneSchema,
  deliveryAddress: cleanString(5, 260)
}).strict();

export const updateOrderStatusSchema = z.object({
  status: z.enum(['pending_review', 'confirmed', 'in_production', 'quality_check', 'delivered', 'cancelled']),
  adminNote: z.string().max(400).optional().transform((v) => (v ? sanitizeText(v) : ''))
}).strict();

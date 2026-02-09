// biome-ignore-all lint: <pailako>
/**
 *
 * @param review number (review in .5 significant(5))
 * @returns array[] e.g [1,1,1,.5,0] for 3.5
 */

import type { ChangeEvent } from 'react';

export const reviewStarArray = (review: number): number[] => {
  return Array.from({ length: 5 }, (_, i) =>
    i < Math.floor(review) ? 1 : i < review ? 0.5 : 0,
  );
};

const formatToOneDecimal = (value: number) => Number(value.toFixed(1));

/**
 *
 * @param from "in" | "cm"
 * @param to "in" | "cm"
 * @param value number (to be calculated)
 * @returns number (one decimal number)
 */

export const cm_inch_converter = (
  from: 'in' | 'cm',
  to: 'in' | 'cm',
  value: number,
): number => {
  if (from === 'cm' && to === 'in') {
    return formatToOneDecimal(value * 0.393701);
  } else if (from === 'in' && to === 'cm') {
    return formatToOneDecimal(value * 2.54);
  } else {
    return formatToOneDecimal(value);
  }
};

/**
 *
 * @param from "kg" | "lbs"
 * @param to  "kg" | "lbs"
 * @param value number (to be calculated)
 * @returns number (one decimal number)
 */

export const kg_lbs_converter = (
  from: 'kg' | 'lbs',
  to: 'kg' | 'lbs',
  value: number,
): number => {
  if (from === 'kg' && to === 'lbs') {
    return formatToOneDecimal(value * 2.20462);
  } else if (from === 'lbs' && to === 'kg') {
    return formatToOneDecimal(value * 0.453592);
  } else {
    return formatToOneDecimal(value);
  }
};

/**
 *
 * @param event ChangeEvent<HTMLInputElement>
 * @returns {files , displayUrl}
 */

export const getImageData = (event: ChangeEvent<HTMLInputElement>) => {
  const dataTransfer = new DataTransfer();
  Array.from(event.target.files!).forEach((image) =>
    dataTransfer.items.add(image as File),
  );

  const files = dataTransfer.files;
  const firstFile = event.target.files?.[0];
  const displayUrl = firstFile ? URL.createObjectURL(firstFile) : undefined;

  return { files, displayUrl };
};

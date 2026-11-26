import type { Type } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

/** ADR-013: the envelope of every list. */
export type Page<T> = { items: T[]; nextCursor: string | null };

/** OpenAPI schema of `Page<T>`; Swagger needs one named class per item type. */
export function pageOf<T>(item: Type<T>, name: string): Type<Page<T>> {
  class PageDto implements Page<T> {
    @ApiProperty({ type: [item] })
    items!: T[];

    @ApiProperty({ type: String, nullable: true })
    nextCursor!: string | null;
  }
  Object.defineProperty(PageDto, 'name', { value: name });
  return PageDto;
}

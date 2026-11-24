import type { ArgumentMetadata } from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ApiErrorException } from './api-error.js';
import { createValidationPipe } from './validation-pipe.js';

class Child {
  @IsString()
  name!: string;
}

class Parent {
  @IsString()
  @IsNotEmpty()
  @MaxLength(3)
  title!: string;

  @ValidateNested()
  @Type(() => Child)
  child!: Child;
}

class Pair {
  @IsString()
  a!: string;

  @IsString()
  b!: string;
}

class Undecorated {}

const body = (metatype: ArgumentMetadata['metatype']): ArgumentMetadata => ({
  type: 'body',
  metatype,
});

async function refusal(value: unknown, metatype: ArgumentMetadata['metatype']) {
  const error: unknown = await createValidationPipe()
    .transform(value, body(metatype))
    .then(
      () => undefined,
      (caught: unknown) => caught,
    );
  expect(error).toBeInstanceOf(ApiErrorException);
  const exception = error as ApiErrorException;
  expect(exception.getStatus()).toBe(400);
  return exception.getResponse() as {
    code: string;
    fieldErrors?: Record<string, string[]>;
  };
}

describe('createValidationPipe', () => {
  it('returns a DTO instance for a valid body (AC-6)', async () => {
    const result: unknown = await createValidationPipe().transform(
      { a: 'x', b: 'y' },
      body(Pair),
    );

    expect(result).toBeInstanceOf(Pair);
    expect(result).toEqual({ a: 'x', b: 'y' });
  });

  it('turns constraint keys into snake_case codes per property (AC-6)', async () => {
    const response = await refusal({ title: '', child: { name: 'n' } }, Parent);

    expect(response).toEqual({
      code: 'validation_failed',
      fieldErrors: { title: ['is_not_empty'] },
    });
  });

  it('reports every failed constraint of a property (stopAtFirstError false) (AC-6)', async () => {
    const response = await refusal(
      { title: 12345, child: { name: 'n' } },
      Parent,
    );

    expect(response.fieldErrors?.title?.sort()).toEqual([
      'is_string',
      'max_length',
    ]);
  });

  it('reports a nested failure under a dot-joined path (AC-6)', async () => {
    const response = await refusal({ title: 'ok', child: { name: 1 } }, Parent);

    expect(response.fieldErrors).toEqual({ 'child.name': ['is_string'] });
  });

  it('reports an undeclared property as whitelist_validation (AC-5, AC-6)', async () => {
    const response = await refusal({ a: 'x', b: 'y', extra: 1 }, Pair);

    expect(response).toEqual({
      code: 'validation_failed',
      fieldErrors: { extra: ['whitelist_validation'] },
    });
  });

  it('never coerces a number to a string (AC-6)', async () => {
    const response = await refusal({ a: 1, b: 'y' }, Pair);

    expect(response.fieldErrors).toEqual({ a: ['is_string'] });
  });

  it('reports both properties for a missing body (AC-6)', async () => {
    const response = await refusal(undefined, Pair);

    expect(Object.keys(response.fieldErrors ?? {}).sort()).toEqual(['a', 'b']);
  });

  it('drops an error without a property and omits fieldErrors when nothing is left (AC-6)', async () => {
    const response = await refusal({}, Undecorated);

    expect(response).toEqual({ code: 'validation_failed' });
  });

  it.each([
    ['an array', []],
    ['null', null],
    ['a string', 'x'],
    ['a number', 1],
  ])(
    'refuses %s as a body with 400 and no fieldErrors (F13)',
    async (_name, value) => {
      expect(await refusal(value, Pair)).toEqual({ code: 'validation_failed' });
    },
  );

  it('never carries the submitted value in the response (AC-5)', async () => {
    const response = await refusal({ a: 'S3cret!', b: 7 }, Pair);

    expect(response.fieldErrors).toEqual({ b: ['is_string'] });
    expect(JSON.stringify(response)).not.toContain('S3cret!');
  });
});

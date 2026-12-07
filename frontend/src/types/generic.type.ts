import type React from "react";

export type ObjectKeys<T extends object> = keyof {
  [K in keyof T as string extends K ? never : number extends K ? never : symbol extends K ? never : K]: T[K];
};

export type KeyOf<T extends object, K extends keyof T> = T[K];

export type ValueOf<T> = T[keyof T];

export type Nullable<T> = T | null;

export type ReactProps<T extends React.ElementType> = React.ComponentProps<T>;

export type ReactProp<
  T extends React.ElementType,
  K extends keyof ReactProps<T>
> = ReactProps<T>[K];

export type ReactElementRef<T extends React.ElementType> =
  React.ComponentPropsWithRef<T>["ref"];

type FormInputElement = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
export type ReactChangeEventHandler = (event?: React.ChangeEvent<FormInputElement, FormInputElement>) => void;

export interface AuditableEntity {
  createdBy: string;
  createdAt: string; // ISO 8601 LocalDateTime string
  modifiedBy?: string;
  modifiedAt?: string; // ISO 8601 LocalDateTime string
}

export type ArrayItemValue<
  A extends readonly object[],
  K extends keyof A[number]
> = A[number][K];
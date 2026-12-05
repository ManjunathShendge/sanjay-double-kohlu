import { View } from 'react-native';
import type { TextInputProps } from 'react-native';
import { Field } from './shop';
import type { Customer } from '@/lib/api/types';
import { customerLimits, digitsOnly, phoneChars, type Errors } from '@/lib/validation';

type Spec = [keyof Customer, string, Pick<TextInputProps, 'keyboardType' | 'autoComplete' | 'autoCapitalize' | 'multiline'>?, ((v: string) => string)?];
const fields: Spec[] = [
  ['fullName', 'Full name', { autoComplete: 'name', autoCapitalize: 'words' }],
  ['email', 'Email address', { keyboardType: 'email-address', autoComplete: 'email', autoCapitalize: 'none' }],
  ['phone', 'Phone number', { keyboardType: 'phone-pad', autoComplete: 'tel' }, phoneChars],
  ['addressLine1', 'House / flat and street', { autoComplete: 'street-address' }],
  ['addressLine2', 'Area / landmark (optional)'],
  ['city', 'City', { autoCapitalize: 'words' }],
  ['state', 'State', { autoCapitalize: 'words' }],
  ['postalCode', 'Pincode', { keyboardType: 'number-pad', autoComplete: 'postal-code' }, digitsOnly],
  ['deliveryNote', 'Delivery note (optional)', { multiline: true }],
];

export function AddressForm({value,onChange,errors={}}:{value:Customer;onChange:(value:Customer)=>void;errors?:Errors<Customer>}) {
  return <View style={{gap:14}}>{fields.map(([key,label,props,clean])=><Field key={key} label={label} value={value[key]} error={errors[key]} maxLength={customerLimits[key]}
    onChangeText={v=>onChange({...value,[key]:clean?clean(v):v})} {...props}/>)}</View>;
}

import React from 'react';
import { Text as RNText, TextInput as RNTextInput, TextProps, TextInputProps } from 'react-native';

export const Text = React.forwardRef<any, TextProps>((props, ref) => {
  return <RNText {...props} ref={ref} style={[{ includeFontPadding: false }, props.style]} />;
});

export const TextInput = React.forwardRef<any, TextInputProps>((props, ref) => {
  return <RNTextInput {...props} ref={ref} style={[{ includeFontPadding: false }, props.style]} />;
});

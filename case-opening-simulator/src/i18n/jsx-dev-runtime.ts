import {jsxDEV as render} from 'react/jsx-dev-runtime'
import {localProps} from './language'
export {Fragment} from 'react/jsx-dev-runtime'
export const jsxDEV:typeof render = (type,props,key,staticChildren,source,self)=>render(type,localProps(type,props as Record<string,unknown>),key,staticChildren,source,self)

import {jsx as render,jsxs as many} from 'react/jsx-runtime'
import {localProps} from './language'
export {Fragment} from 'react/jsx-runtime'
export const jsx:typeof render = (type,props,key)=>render(type,localProps(type,props as Record<string,unknown>),key)
export const jsxs:typeof many = (type,props,key)=>many(type,localProps(type,props as Record<string,unknown>),key)

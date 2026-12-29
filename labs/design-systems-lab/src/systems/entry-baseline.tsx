import { mount } from './host'
import { Provider, registry } from './baseline'

mount('baseline', registry, Provider)

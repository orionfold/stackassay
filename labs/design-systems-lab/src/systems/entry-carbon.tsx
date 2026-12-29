import { mount } from './host'
import { Provider, registry } from './carbon'

mount('carbon', registry, Provider)

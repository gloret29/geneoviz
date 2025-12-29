import { parse } from 'parse-gedcom';

export interface Individual {
    id: string;
    name: string;
    firstName: string;
    lastName: string;
    sex: 'M' | 'F' | 'U';
    birthDate?: string;
    birthPlace?: string;
    deathDate?: string;
    deathPlace?: string;
    parentsFamilyId?: string;
    familiesAsSpouse: string[];
}

export interface Family {
    id: string;
    husbandId?: string;
    wifeId?: string;
    children: string[];
    marriageDate?: string;
    marriagePlace?: string;
}

export interface GenealogyData {
    individuals: Map<string, Individual>;
    families: Map<string, Family>;
}

export function parseGedcom(content: string): GenealogyData {
    const parsed = parse(content);
    const individuals = new Map<string, Individual>();
    const families = new Map<string, Family>();

    const children = (parsed as any).children || [];

    // Helper to normalize IDs: strip '@' and trim to ensure matching between pointers and definitions
    const normalizeId = (id: string | undefined) => {
        if (!id) return '';
        // Remove all '@' symbols which are often used in GEDCOM for pointers (e.g. @I1@ -> I1)
        return id.replace(/@/g, '').trim();
    };

    // Helper to extract pointer from a node (parse-gedcom stores pointers in data.pointer, not value)
    const getPointer = (node: any): string => {
        return normalizeId(node?.data?.pointer || node?.value);
    };

    // First pass: Create all individuals and families
    children.forEach((node: any) => {
        // Handle both 'pointer' (v1.x) and 'data.xref_id' (other versions)
        const id = normalizeId(node.pointer || node.data?.xref_id);
        const tag = node.tag || node.type;
        const subNodes = node.tree || node.children || []; // Check 'tree' (common) and 'children'

        if (tag === 'INDI') {
            if (!id) return;

            const nameNode = subNodes.find((n: any) => (n.tag || n.type) === 'NAME');
            // Remove slashes often used in GEDCOM names like "John /Doe/"
            const name = nameNode ? nameNode.value?.replace(/\//g, '').trim() : 'Inconnu';
            const sexNode = subNodes.find((n: any) => (n.tag || n.type) === 'SEX');
            const sex = sexNode ? sexNode.value?.trim().toUpperCase() : 'U';

            const birtNode = subNodes.find((n: any) => (n.tag || n.type) === 'BIRT');
            const birthDate = (birtNode?.tree || birtNode?.children)?.find((n: any) => (n.tag || n.type) === 'DATE')?.value?.trim();
            const birthPlace = (birtNode?.tree || birtNode?.children)?.find((n: any) => (n.tag || n.type) === 'PLAC')?.value?.trim();

            const deatNode = subNodes.find((n: any) => (n.tag || n.type) === 'DEAT');
            const deathDate = (deatNode?.tree || deatNode?.children)?.find((n: any) => (n.tag || n.type) === 'DATE')?.value?.trim();
            const deathPlace = (deatNode?.tree || deatNode?.children)?.find((n: any) => (n.tag || n.type) === 'PLAC')?.value?.trim();

            const famcNode = subNodes.find((n: any) => (n.tag || n.type) === 'FAMC');
            const parentsFamilyId = getPointer(famcNode);

            const famsNodes = subNodes.filter((n: any) => (n.tag || n.type) === 'FAMS');
            const familiesAsSpouse = famsNodes.map((n: any) => getPointer(n)).filter(Boolean);

            const [firstName, lastName] = (nameNode?.value || '').split('/') || [];

            individuals.set(id, {
                id,
                name,
                firstName: firstName?.replace(/\//g, '').trim() || 'Inconnu',
                lastName: lastName?.replace(/\//g, '').trim() || name,
                sex: (sex === 'M' || sex === 'F') ? sex : 'U',
                birthDate,
                birthPlace,
                deathDate,
                deathPlace,
                parentsFamilyId,
                familiesAsSpouse
            });
        } else if (tag === 'FAM') {
            if (!id) return;

            const husbNode = subNodes.find((n: any) => (n.tag || n.type) === 'HUSB');
            const wifeNode = subNodes.find((n: any) => (n.tag || n.type) === 'WIFE');
            const chilNodes = subNodes.filter((n: any) => (n.tag || n.type) === 'CHIL');
            const marrNode = subNodes.find((n: any) => (n.tag || n.type) === 'MARR');
            const marriageDate = (marrNode?.tree || marrNode?.children)?.find((n: any) => (n.tag || n.type) === 'DATE')?.value?.trim();
            const marriagePlace = (marrNode?.tree || marrNode?.children)?.find((n: any) => (n.tag || n.type) === 'PLAC')?.value?.trim();

            families.set(id, {
                id,
                husbandId: getPointer(husbNode),
                wifeId: getPointer(wifeNode),
                children: chilNodes.map((n: any) => getPointer(n)).filter(Boolean),
                marriageDate,
                marriagePlace
            });
        }
    });

    // Second pass: Cross-link everything to ensure consistency
    // This is crucial because some GEDCOM files are inconsistent in their internal pointers
    families.forEach((fam, famId) => {
        // Link husband back to this family as a spouse
        if (fam.husbandId) {
            const husb = individuals.get(fam.husbandId);
            if (husb && !husb.familiesAsSpouse.includes(famId)) {
                husb.familiesAsSpouse.push(famId);
            }
        }
        // Link wife back to this family as a spouse
        if (fam.wifeId) {
            const wife = individuals.get(fam.wifeId);
            if (wife && !wife.familiesAsSpouse.includes(famId)) {
                wife.familiesAsSpouse.push(famId);
            }
        }
        // Link children back to this family as their parents' family
        fam.children.forEach(childId => {
            const child = individuals.get(childId);
            if (child && !child.parentsFamilyId) {
                child.parentsFamilyId = famId;
            }
        });
    });

    // Final Validation and Logging
    const withParents = Array.from(individuals.values()).filter(i => !!i.parentsFamilyId).length;
    const withSpouse = Array.from(individuals.values()).filter(i => i.familiesAsSpouse.length > 0).length;

    console.log(`[Parser] Found ${individuals.size} individuals.`);
    console.log(`[Parser] Found ${families.size} families.`);
    console.log(`[Parser] Individuals with parent links: ${withParents}`);
    console.log(`[Parser] Individuals with spouse links: ${withSpouse}`);

    return { individuals, families };
}
